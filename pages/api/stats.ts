import type { NextApiRequest, NextApiResponse } from 'next'
import { supabaseAdmin, BackendNotConfiguredError } from '../../lib/supabase'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end()
  try {
    const sb = supabaseAdmin()
    // Starter photos that real uploads have replaced are not counted
    const ACTIVE = 'is_seed.eq.false,retired_at.is.null'
    const { count, error: countErr } = await sb.from('chairs').select('*', { count: 'exact', head: true }).or(ACTIVE)
    if (countErr) throw new Error(`DB count: ${countErr.message}`)
    const { data: byCountry, error: listErr } = await sb.from('chairs').select('country,country_flag,chair_type').or(ACTIVE)
    if (listErr) throw new Error(`DB select: ${listErr.message}`)

    const map: Record<string, { count: number; flag: string }> = {}
    for (const r of byCountry ?? []) {
      if (!map[r.country]) map[r.country] = { count: 0, flag: r.country_flag }
      map[r.country].count++
    }
    const types: Record<string, number> = {}
    for (const r of byCountry ?? []) if (r.chair_type) types[r.chair_type] = (types[r.chair_type] ?? 0) + 1
    const top_types = Object.entries(types)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([chair_type, count]) => ({ chair_type, count }))

    const top = Object.entries(map)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5)
      .map(([country, v]) => ({ country, count: v.count, flag: v.flag }))

    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120')
    return res.status(200).json({
      total: count ?? 0,
      countries: Object.keys(map).length,
      top_countries: top,
      top_types,
    })
  } catch (err: unknown) {
    // Before, a failed query showed up as "0 chairs". Now it is an error.
    console.error('[stats]', err)
    if (err instanceof BackendNotConfiguredError) {
      return res.status(503).json({ error: 'The chair network is offline (backend not configured).' })
    }
    return res.status(500).json({ error: 'Could not load stats.' })
  }
}
