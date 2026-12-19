import type { NextApiRequest, NextApiResponse } from 'next'
import { supabaseAdmin, BackendNotConfiguredError } from '../../lib/supabase'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end()
  try {
    const sb = supabaseAdmin()
    const { count, error: countErr } = await sb.from('chairs').select('*', { count: 'exact', head: true })
    if (countErr) throw new Error(`DB count: ${countErr.message}`)
    const { data: byCountry, error: listErr } = await sb.from('chairs').select('country,country_flag')
    if (listErr) throw new Error(`DB select: ${listErr.message}`)

    const map: Record<string, { count: number; flag: string }> = {}
    for (const r of byCountry ?? []) {
      if (!map[r.country]) map[r.country] = { count: 0, flag: r.country_flag }
      map[r.country].count++
    }
    const top = Object.entries(map)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5)
      .map(([country, v]) => ({ country, count: v.count, flag: v.flag }))

    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120')
    return res.status(200).json({ total: count ?? 0, top_countries: top })
  } catch (err: unknown) {
    // Before, a failed query showed up as "0 chairs". Now it is an error.
    console.error('[stats]', err)
    if (err instanceof BackendNotConfiguredError) {
      return res.status(503).json({ error: 'The chair network is offline (backend not configured).' })
    }
    return res.status(500).json({ error: 'Could not load stats.' })
  }
}
