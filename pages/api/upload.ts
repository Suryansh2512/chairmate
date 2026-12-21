import type { NextApiRequest, NextApiResponse } from 'next'
import { v4 as uuidv4 } from 'uuid'
import { supabaseAdmin, BackendNotConfiguredError } from '../../lib/supabase'
import {
  processImage, parseEmbedding, InvalidImageError, EMBED_VERSION,
} from '../../lib/analysis'
import { matchScore, rankMatches, Candidate } from '../../lib/matchSpace'
import { DINO_DIMS } from '../../lib/dino'
import { buildReport } from '../../lib/report'
import { allowUpload, UPLOAD_LIMIT } from '../../lib/rateLimit'
import { moderate } from '../../lib/moderation'
import { checkOwnerName } from '../../lib/ownerName'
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
// Starter chairs have hand-checked types. When one is at least this close
// (raw blended similarity), the new chair takes its type: on the 77 starter
// chairs, leave-one-out, that got 48 types exactly right against 40 for
// CLIP's guess from the type descriptions alone.
const SEED_TYPE_MIN = 0.45
// Starter photos make way for real chairs. When a new upload is at least
// this close (raw blended similarity, a 69% match on screen) to an active
// starter photo, the closest one is hidden: kept in the table with
// retired_at set, left out of matching, the gallery and the stats. On the
// starter photos themselves, 72% of pairs this close share a chair type.
// Starters for chair types nobody has uploaded yet stay.
const RETIRE_SEED_MIN = 0.6

// Columns returned to the browser. The embedding is not sent back.
const PUBLIC_COLUMNS =
  'id,image_url,country,country_flag,chair_type,rarity_score,structural_score,' +
  'emotional_score,student_prob,era,scientific_name,likely_owner,uploaded_at,credit,credit_url,owner_name'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end()

  try {
    const sb = supabaseAdmin()

    // --- Optional public name. Checked first so a bad name does not use
    // up one of the visitor's hourly uploads.
    const nameCheck = checkOwnerName((req.body ?? {}).name)
    if (!nameCheck.ok) return res.status(422).json({ error: nameCheck.error })

    // --- One visitor gets UPLOAD_LIMIT uploads an hour ------------------
    if (!(await allowUpload(sb, req))) {
      return res.status(429).json({
        error: `The chair network needs a breather. You can upload ${UPLOAD_LIMIT} chairs an hour; try again a bit later.`,
      })
    }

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
    const { jpeg, embedding, dino, photoClip, nsfw, hash } = await processImage(imgBuffer)

    // --- Only chairs, and nothing unfit for a public gallery -------------
    // Rejected photos are never stored.
    const verdict = moderate(photoClip, nsfw)
    if (verdict === 'unsafe') {
      return res.status(422).json({ error: 'This photo can\'t be added to the chair registry. Please upload a chair.' })
    }
    if (verdict === 'not_chair') {
      return res.status(422).json({
        error: 'Our analysts looked very closely. That is not a chair. Please upload a photo of a chair, with the chair filling most of the picture.',
      })
    }

    // --- Resolve country ------------------------------------------------
    const countryObj =
      COUNTRIES.find(c => c.name === countryName) ??
      COUNTRIES[Math.abs(hash) % COUNTRIES.length]

    // --- Find similar chairs (CLIP + DINOv2 embeddings, compared in JS) ---
    // Only chairs embedded the same way can be compared. Rows from older
    // versions are skipped until `npm run backfill` re-embeds them.
    // Starter chairs (is_seed) are always compared, so they don't drop out
    // of the newest-500 window as real uploads pile up.
    const [recent, seeds] = await Promise.all([
      sb.from('chairs')
        .select(`${PUBLIC_COLUMNS},embedding,dino_embedding`)
        .eq('is_seed', false)
        .eq('embed_version', EMBED_VERSION)
        .order('uploaded_at', { ascending: false })
        .limit(500),
      sb.from('chairs')
        .select(`${PUBLIC_COLUMNS},embedding,dino_embedding`)
        .eq('is_seed', true)
        .is('retired_at', null)
        .eq('embed_version', EMBED_VERSION)
        .limit(1000),
    ])
    if (recent.error) throw new Error(`DB select: ${recent.error.message}`)
    if (seeds.error) throw new Error(`DB select seeds: ${seeds.error.message}`)
    const candidates = [...(recent.data ?? []), ...(seeds.data ?? [])]

    const seedIds = new Set((seeds.data ?? []).map(r => r.id))
    const usable: Candidate<Omit<MatchedChair, 'similarity'>>[] = []
    for (const row of candidates as unknown as Record<string, unknown>[]) {
      const emb = parseEmbedding(row.embedding)
      const dinoEmb = parseEmbedding(row.dino_embedding, DINO_DIMS)
      if (!emb || !dinoEmb) continue
      const { embedding: _e, dino_embedding: _d, ...rest } = row
      usable.push({ row: rest as unknown as Omit<MatchedChair, 'similarity'>, clip: emb, dino: dinoEmb })
    }
    // The same photo uploaded before is left out: it is not a match, it is the
    // same chair. A photo someone else uploaded twice is listed once.
    const { ranked: matches, top, repeats } = rankMatches(embedding, dino, usable, 5)
    // similarity goes out as a 0..1 match score, not the raw value
    const top5 = top.map(m => ({ ...m, similarity: matchScore(m.similarity) }))

    // --- Chair report, read from the photo by CLIP ----------------------
    // (the type comes from a close starter chair when there is one)
    const analysis = buildReport(embedding)
    const nearSeed = matches.find(m => seedIds.has(m.id))
    if (nearSeed && nearSeed.similarity >= SEED_TYPE_MIN) {
      analysis.chair_type = nearSeed.chair_type
      analysis.scientific_name = nearSeed.scientific_name
    }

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
        dino_embedding:   JSON.stringify(dino),
        embed_version:    EMBED_VERSION,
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
        owner_name:       nameCheck.name,
      })
      .select(PUBLIC_COLUMNS)
      .single()

    if (dbErr || !inserted) throw new Error(`DB insert: ${dbErr?.message ?? 'no row returned'}`)
    const chair = inserted as unknown as Omit<MatchedChair, 'similarity'>

    // --- Retire the starter photo this chair replaces ---------------------
    // Not for a photo that is already in the registry: uploading one picture
    // again and again must not empty out a chair type. A failure here only
    // gets logged; the upload itself worked.
    if (repeats === 0 && nearSeed && nearSeed.similarity >= RETIRE_SEED_MIN) {
      const { error: retireErr } = await sb
        .from('chairs')
        .update({ retired_at: new Date().toISOString(), retired_by: chair.id })
        .eq('id', nearSeed.id)
        .eq('is_seed', true)
        .is('retired_at', null)
      if (retireErr) console.error('[upload] retire starter photo:', retireErr.message)
    }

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
