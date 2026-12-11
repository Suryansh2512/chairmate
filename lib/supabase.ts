import { createClient, SupabaseClient } from '@supabase/supabase-js'

export class BackendNotConfiguredError extends Error {
  constructor() {
    super('Backend not configured: set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY')
  }
}

let admin: SupabaseClient | null = null

// Server-only client (uses the service role key). Never import this in browser code.
export function supabaseAdmin(): SupabaseClient {
  if (admin) return admin
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new BackendNotConfiguredError()
  admin = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  return admin
}
