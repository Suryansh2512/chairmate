import { NextApiRequest, NextApiResponse } from 'next'
import { IncomingForm, Fields, Files } from 'formidable'
import fs from 'fs'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'
import { supabaseAdmin } from '../../lib/supabase'
import { generateEmbedding, cosineSimilarity } from '../../lib/embeddings'
import { analyzeChair, hashBuffer, getCompatibilityNarrative } from '../../lib/chairAnalysis'
import { SAMPLE_COUNTRIES, Chair } from '../../lib/types'

export const config = {
  api: {
    bodyParser: false,
  },
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    // Parse multipart form
    const { fields, files } = await parseForm(req)
    const imageFile = Array.isArray(files.image) ? files.image[0] : files.image
    const country = Array.isArray(fields.country) ? fields.country[0] : (fields.country || 'Unknown')

    if (!imageFile) {
      return res.status(400).json({ error: 'No image provided' })
    }

    // Read the file
    const fileBuffer = fs.readFileSync(imageFile.filepath)
    const fileName = `${uuidv4()}.${getExtension(imageFile.originalFilename || 'image.jpg')}`

    // Upload to Supabase Storage
    const supabase = supabaseAdmin()
    const { data: storageData, error: storageError } = await supabase.storage
      .from('chairs')
      .upload(fileName, fileBuffer, {
        contentType: imageFile.mimetype || 'image/jpeg',
        cacheControl: '3600',
      })

    if (storageError) throw new Error(`Storage error: ${storageError.message}`)

    const { data: { publicUrl } } = supabase.storage
      .from('chairs')
      .getPublicUrl(fileName)

    // Generate embedding
    const embedding = await generateEmbedding(fileBuffer)
    const fileHash = hashBuffer(fileBuffer)
    const analysis = analyzeChair(fileHash)

    // Pick a random country if not provided
    const countryData = SAMPLE_COUNTRIES.find(c => c.name === country)
      || SAMPLE_COUNTRIES[Math.floor(Math.random() * SAMPLE_COUNTRIES.length)]

    // Store in database
    const { data: chairData, error: dbError } = await supabase
      .from('chairs')
      .insert({
        image_url: publicUrl,
        embedding: JSON.stringify(embedding),
        country: countryData.name,
        country_flag: countryData.flag,
        rarity_score: analysis.rarity_score,
        chair_type: analysis.chair_type,
        likely_owner: analysis.likely_owner,
        uploaded_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (dbError) throw new Error(`DB error: ${dbError.message}`)

    // Find similar chairs using pgvector or JS cosine similarity fallback
    const matches = await findSimilarChairs(supabase, embedding, chairData.id)

    // Attach compatibility scores and narratives
    const compatibility = matches.length > 0 ? Math.round(matches[0].similarity * 100) : 72
    const topMatch = matches[0]

    return res.status(200).json({
      uploaded_chair: { ...chairData, analysis },
      matches: matches.slice(0, 5),
      compatibility,
      narrative: topMatch
        ? getCompatibilityNarrative(compatibility)
        : 'Your chair stands alone. The first of its kind in our database. A pioneer.',
      connection_message: topMatch
        ? `You and someone in ${topMatch.country} have unknowingly attended the same chair meeting.`
        : 'Your chair has been logged. Future generations will be matched to it.',
    })
  } catch (error: any) {
    console.error('Upload error:', error)
    return res.status(500).json({ error: error.message || 'Internal server error' })
  }
}

async function findSimilarChairs(supabase: any, embedding: number[], excludeId: string) {
  // Try pgvector first (most efficient)
  try {
    const { data, error } = await supabase.rpc('find_similar_chairs', {
      query_embedding: embedding,
      exclude_id: excludeId,
      match_count: 5,
    })
    if (!error && data) return data
  } catch {
    // Fall through to JS fallback
  }

  // JS cosine similarity fallback — fetch all chairs and compare in-memory
  const { data: allChairs, error } = await supabase
    .from('chairs')
    .select('*')
    .neq('id', excludeId)
    .limit(100)

  if (error || !allChairs) return []

  const withSimilarity = allChairs
    .map((chair: any) => {
      let embeddingArray: number[] = []
      try {
        embeddingArray = typeof chair.embedding === 'string'
          ? JSON.parse(chair.embedding)
          : chair.embedding
      } catch {
        return null
      }

      const similarity = cosineSimilarity(embedding, embeddingArray)
      return { ...chair, similarity }
    })
    .filter(Boolean)
    .sort((a: any, b: any) => b.similarity - a.similarity)
    .slice(0, 5)

  return withSimilarity
}

function parseForm(req: NextApiRequest): Promise<{ fields: Fields; files: Files }> {
  return new Promise((resolve, reject) => {
    const form = new IncomingForm({
      maxFileSize: 10 * 1024 * 1024, // 10MB
      keepExtensions: true,
    })
    form.parse(req, (err, fields, files) => {
      if (err) reject(err)
      else resolve({ fields, files })
    })
  })
}

function getExtension(filename: string): string {
  return path.extname(filename).slice(1) || 'jpg'
}
