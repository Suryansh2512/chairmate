import type { NextApiRequest, NextApiResponse } from 'next'
import { supabaseAdmin, BackendNotConfiguredError } from '../../lib/supabase'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end()

  const limit  = Math.min(Math.max(Math.trunc(Number(req.query.limit)) || 24, 1), 100)
  const offset = Math.max(Math.trunc(Number(req.query.offset)) || 0, 0)

  try {
    const sb = supabaseAdmin()
    const { data, error } = await sb
      .from('chairs')
      .select('id,image_url,country,country_flag,chair_type,rarity_score,uploaded_at,credit,credit_url,owner_name')
      // Starter photos that real uploads replaced (RETIRE_SEED_MIN in upload.ts) stay out
      .or('is_seed.eq.false,retired_at.is.null')
      .order('uploaded_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (error) throw new Error(`DB select: ${error.message}`)
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60')
    return res.status(200).json({ chairs: data ?? [] })
  } catch (err: unknown) {
    // Details go to the server log, never to the browser
    console.error('[chairs]', err)
    if (err instanceof BackendNotConfiguredError) {
      return res.status(503).json({ error: 'The chair network is offline (backend not configured).' })
    }
    return res.status(500).json({ error: 'Could not load the chair registry.' })
  }
}
