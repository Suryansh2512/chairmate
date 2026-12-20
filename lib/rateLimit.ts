import { createHmac } from 'crypto'
import type { NextApiRequest } from 'next'
import type { SupabaseClient } from '@supabase/supabase-js'

/** Uploads one visitor may make per window */
export const UPLOAD_LIMIT = 20
export const UPLOAD_WINDOW_SECONDS = 60 * 60

/** The visitor's IP. On Vercel the first x-forwarded-for entry is the client. */
function clientIp(req: NextApiRequest): string {
  const fwd = req.headers['x-forwarded-for']
  const first = (Array.isArray(fwd) ? fwd[0] : fwd)?.split(',')[0]?.trim()
  const real = req.headers['x-real-ip']
  return first || (Array.isArray(real) ? real[0] : real) || req.socket.remoteAddress || 'unknown'
}

/**
 * The IP is never stored. This keyed hash lets the limit tell visitors apart
 * without keeping their address: without the server's secret it can't be
 * turned back into an IP, even by guessing.
 */
function ipKey(req: NextApiRequest): string {
  const secret = process.env.RATE_LIMIT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || 'chairmate'
  return createHmac('sha256', secret).update(clientIp(req)).digest('hex').slice(0, 32)
}

/**
 * Records an upload attempt and says whether the visitor is still under the
 * limit (see try_upload_attempt in supabase-setup.sql). If the check itself
 * fails, the upload is allowed: a broken limit should not take the app down.
 */
export async function allowUpload(sb: SupabaseClient, req: NextApiRequest): Promise<boolean> {
  const { data, error } = await sb.rpc('try_upload_attempt', {
    p_ip_hash: ipKey(req),
    p_limit: UPLOAD_LIMIT,
    p_window_seconds: UPLOAD_WINDOW_SECONDS,
  })
  if (error) {
    console.error('[rate limit] check failed, allowing upload:', error.message)
    return true
  }
  return data === true
}
