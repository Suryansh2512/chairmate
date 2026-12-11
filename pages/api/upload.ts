import type { NextApiRequest, NextApiResponse } from 'next'
import { v4 as uuidv4 } from 'uuid'
import { supabaseAdmin, BackendNotConfiguredError } from '../../lib/supabase'
import {
  cosine, processImage, parseEmbedding, InvalidImageError,
} from '../../lib/analysis'
import { matchScore } from '../../lib/clip'
import { buildReport } from '../../lib/report'
import { COUNTRIES, pickConnectionMsg, compatNarrative, MatchedChair } from '../../lib/types'

// The browser shrinks photos before sending them (see pages/index.tsx), so a
// real upload is well under 1 MB. Vercel rejects request bodies over 4.5 MB.
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '4mb',
    },
  },
}

const MAX_IMAGE_BYTES = 3 * 1024 * 1024

// Columns returned to the browser. The embedding is not sent back.
const PUBLIC_COLUMNS =
  'id,image_url,country,country_flag,chair_type,rarity_score,structural_score,' +
  'emotional_score,student_prob,era,scientific_name,likely_owner,uploaded_at'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end()

  try {
    const { imageBase64, country: countryName } = (req.body ?? {}) as {
      imageBase64?: unknown
      country?: unknown
    }

    if (typeof imageBase64 !== 'string' || imageBase64.length === 0) {
      return res.status(400).json({ error: 'No image provided.' })
    }

    // --- Decode base64 to bytes -----------------------------------------
    const base64Data = imageBase64.includes(',')
      ? imageBase64.slice(imageBase64.indexOf(',') + 1)
      : imageBase64
    const imgBuffer = Buffer.from(base64Data, 'base64')
    if (imgBuffer.length === 0) return res.status(400).json({ error: 'No image provided.' })
    if (imgBuffer.length > MAX_IMAGE_BYTES) {
      return res.status(413).json({ error: 'Image is too large.' })
    }

    // --- Validate, strip metadata, embed --------------------------------
    const { jpeg, embedding, hash } = await processImage(imgBuffer)

    // --- Resolve country ------------------------------------------------
    const countryObj =
      COUNTRIES.find(c => c.name === countryName) ??
      COUNTRIES[Math.abs(hash) % COUNTRIES.length]

    const sb = supabaseAdmin()

    // --- Find similar chairs (CLIP embeddings, cosine in JS) -------------
    // Only chairs with a valid CLIP embedding can be compared. Seed rows and
    // rows from the old colour-histogram version are skipped until
    // `npm run backfill` re-embeds them.
    const { data: candidates, error: candErr } = await sb
      .from('chairs')
      .select(`${PUBLIC_COLUMNS},embedding`)
      .not('embedding', 'is', null)
      .order('uploaded_at', { ascending: false })
      .limit(500)

    if (candErr) throw new Error(`DB select: ${candErr.message}`)

    const matches: MatchedChair[] = []
    for (const row of (candidates ?? []) as unknown as Record<string, unknown>[]) {
      const emb = parseEmbedding(row.embedding)
      if (!emb) continue
      const { embedding: _omit, ...rest } = row
      matches.push({ ...(rest as unknown as Omit<MatchedChair, 'similarity'>), similarity: cosine(embedding, emb) })
    }
    matches.sort((a, b) => b.similarity - a.similarity)
    // similarity goes out as a 0..1 match score, not the raw cosine
    const top5 = matches.slice(0, 5).map(m => ({ ...m, similarity: matchScore(m.similarity) }))

    // --- Chair report, read from the photo by CLIP ----------------------
    const analysis = buildReport(embedding)

    // --- Upload image to Supabase Storage --------------------------------
    const fileName = `${uuidv4()}.jpg`

    const { error: storageErr } = await sb.storage
      .from('chairs')
      .upload(fileName, jpeg, {
        contentType: 'image/jpeg',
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
      })
      .select(PUBLIC_COLUMNS)
      .single()

    if (dbErr || !inserted) throw new Error(`DB insert: ${dbErr?.message ?? 'no row returned'}`)
    const chair = inserted as unknown as Omit<MatchedChair, 'similarity'>

    const compatibility = top5.length > 0 ? Math.round(top5[0].similarity * 100) : 0

    return res.status(200).json({
      chair,
      matches:        top5,
      compatibility,
      narrative:      top5.length > 0
        ? compatNarrative(compatibility)
        : 'No other chairs have been analysed yet. Yours stands alone.',
      connection_msg: top5.length > 0
        ? pickConnectionMsg(top5[0].country)
        : 'Your chair is the first of its kind. A pioneer.',
    })
  } catch (err: unknown) {
    if (err instanceof InvalidImageError) {
      return res.status(400).json({ error: err.message })
    }
    if (err instanceof BackendNotConfiguredError) {
      console.error('[upload]', err.message)
      return res.status(503).json({ error: 'The chair network is offline (backend not configured).' })
    }
    console.error('[upload]', err)
    return res.status(500).json({ error: 'Something went wrong analysing your chair. Please try again.' })
  }
}
