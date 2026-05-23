import { NextApiRequest, NextApiResponse } from 'next'
import { supabaseAdmin } from '../../lib/supabase'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const supabase = supabaseAdmin()

    const { count } = await supabase
      .from('chairs')
      .select('*', { count: 'exact', head: true })

    const { data: byCountry } = await supabase
      .from('chairs')
      .select('country, country_flag')

    const countryCounts: Record<string, { count: number; flag: string }> = {}
    byCountry?.forEach(row => {
      if (!countryCounts[row.country]) {
        countryCounts[row.country] = { count: 0, flag: row.country_flag }
      }
      countryCounts[row.country].count++
    })

    const topCountries = Object.entries(countryCounts)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5)
      .map(([country, { count, flag }]) => ({ country, count, flag }))

    const { data: mostCommon } = await supabase
      .from('chairs')
      .select('chair_type')
      .order('rarity_score', { ascending: false })
      .limit(1)
      .single()

    const { data: rarest } = await supabase
      .from('chairs')
      .select('chair_type')
      .order('rarity_score', { ascending: true })
      .limit(1)
      .single()

    return res.status(200).json({
      total_chairs: count || 0,
      top_countries: topCountries,
      most_common_type: mostCommon?.chair_type || 'Standard Academic Plastic',
      rarest_type: rarest?.chair_type || 'Unknown. Possibly ancient.',
    })
  } catch (error: any) {
    console.error('Stats error:', error)
    return res.status(500).json({ error: error.message })
  }
}
