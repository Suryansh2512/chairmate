import type { NextApiRequest, NextApiResponse } from 'next'
import { v4 as uuidv4 } from 'uuid'
import { supabaseAdmin } from '../../lib/supabase'
import { colorHistogram, cosine, analyzeFromHash, hashBytes } from '../../lib/analysis'
import { COUNTRIES, pickConnectionMsg, compatNarrative, ChairRecord } from '../../lib/types'

// We receive JSON with a base64-encoded image — no formidable needed.
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '10mb',
    },
  },
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end()

  try {
    const { imageBase64, mimeType, country: countryName } = req.body as {
      imageBase64: string
      mimeType: string
      country?: string
    }

    if (!imageBase64) return res.status(400).json({ error: 'No image provided' })

    // --- Decode base64 to bytes -----------------------------------------
    const base64Data = imageBase64.includes(',')
      ? imageBase64.split(',')[1]
      : imageBase64
    const imgBuffer = Buffer.from(base64Data, 'base64')
    const imgBytes  = new Uint8Array(imgBuffer)

    // --- Generate embedding + analysis ----------------------------------
    const embedding = colorHistogram(imgBytes)
    const hash      = hashBytes(imgBytes)
    const analysis  = analyzeFromHash(hash)

    // --- Resolve country ------------------------------------------------
    const countryObj =
      COUNTRIES.find(c => c.name === countryName) ??
      COUNTRIES[Math.abs(hash) % COUNTRIES.length]

    // --- Upload image to Supabase Storage --------------------------------
    const sb       = supabaseAdmin()
    const ext      = mimeType?.includes('png') ? 'png' : 'jpg'
    const fileName = `${uuidv4()}.${ext}`

    const { error: storageErr } = await sb.storage
      .from('chairs')
      .upload(fileName, imgBuffer, {
        contentType: mimeType ?? 'image/jpeg',
        cacheControl: '31536000',
        upsert: false,
      })

    if (storageErr) throw new Error(`Storage: ${storageErr.message}`)

    const { data: { publicUrl } } = sb.storage.from('chairs').getPublicUrl(fileName)

    // --- Save to DB ------------------------------------------------------
    const { data: inserted, error: dbErr } = await sb
      .from('chairs')
      .insert({
        image_url:        publicUrl,
        embedding:        JSON.stringify(embedding),
        country:          countryObj.name,
        country_flag:     countryObj.flag,
        chair_type:       analysis.chair_type,
        rarity_score:     analysis.rarity_score,
        structural_score: analysis.structural_score,
        emotional_score:  analysis.emotional_score,
        student_prob:     analysis.student_prob,
        era:              analysis.era,
        scientific_name:  analysis.scientific_name,
        likely_owner:     analysis.likely_owner,
        uploaded_at:      new Date().toISOString(),
      })
      .select()
      .single()

    if (dbErr) throw new Error(`DB insert: ${dbErr.message}`)

    // --- Find similar chairs (JS cosine fallback) ----------------------
    const { data: allChairs } = await sb
      .from('chairs')
      .select('*')
      .neq('id', inserted.id)
      .order('uploaded_at', { ascending: false })
      .limit(200)

    const matches = (allChairs ?? [])
      .map((c: any) => {
        let emb: number[] = []
        try { emb = typeof c.embedding === 'string' ? JSON.parse(c.embedding) : c.embedding } catch { return null }
        return { ...c, similarity: cosine(embedding, emb) }
      })
      .filter(Boolean)
      .sort((a: any, b: any) => b.similarity - a.similarity)
      .slice(0, 5)

    const topSim = matches[0]?.similarity ?? 0
    const compatibility = Math.max(45, Math.round(topSim * 100))
    const topCountry = matches[0]?.country ?? 'somewhere'

    return res.status(200).json({
      chair:          inserted,
      matches,
      compatibility,
      narrative:      compatNarrative(compatibility),
      connection_msg: matches.length > 0
        ? pickConnectionMsg(topCountry)
        : 'Your chair is the first of its kind. A pioneer.',
    })
  } catch (err: any) {
    console.error('[upload]', err)
    return res.status(500).json({ error: err.message ?? 'Server error' })
  }
}
