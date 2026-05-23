import { NextApiRequest, NextApiResponse } from 'next'
import { supabaseAdmin } from '../../lib/supabase'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { page = '0', limit = '20', sort = 'recent' } = req.query

  try {
    const supabase = supabaseAdmin()
    const offset = parseInt(page as string) * parseInt(limit as string)

    let query = supabase
      .from('chairs')
      .select('id, image_url, country, country_flag, uploaded_at, rarity_score, chair_type, likely_owner')
      .range(offset, offset + parseInt(limit as string) - 1)

    if (sort === 'rare') {
      query = query.order('rarity_score', { ascending: true })
    } else if (sort === 'common') {
      query = query.order('rarity_score', { ascending: false })
    } else {
      query = query.order('uploaded_at', { ascending: false })
    }

    const { data, error, count } = await query

    if (error) throw error

    return res.status(200).json({ chairs: data || [], total: count })
  } catch (error: any) {
    console.error('Gallery error:', error)
    return res.status(500).json({ error: error.message })
  }
}
