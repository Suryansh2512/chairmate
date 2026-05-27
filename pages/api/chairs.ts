import type { NextApiRequest, NextApiResponse } from 'next'
import { supabaseAdmin } from '../../lib/supabase'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end()

  const limit  = Math.min(Number(req.query.limit  ?? 24), 100)
  const offset = Number(req.query.offset ?? 0)

  try {
    const sb = supabaseAdmin()
    const { data, error } = await sb
      .from('chairs')
      .select('id,image_url,country,country_flag,chair_type,rarity_score,uploaded_at')
      .order('uploaded_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (error) throw error
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60')
    return res.status(200).json({ chairs: data ?? [] })
  } catch (err: any) {
    return res.status(500).json({ error: err.message })
  }
}
