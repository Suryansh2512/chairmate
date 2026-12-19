/**
 * Load the starter chairs from data/starter-chairs.json into the database.
 *
 * A new registry is empty, so the first visitors would have nothing to match
 * with. These are 56 free-licensed Wikimedia Commons photos of common kinds of
 * chair, with their embeddings and reports already worked out. They are
 * marked is_seed, show a photo credit, and can be removed with
 *   delete from chairs where is_seed;
 *
 * Safe to run twice: rows whose image is already in the table are skipped.
 *
 *   npm run seed            (reads .env.local)
 */
import fs from 'fs'
import path from 'path'
import { supabaseAdmin } from '../lib/supabase'

const FILE = path.join(__dirname, '..', 'data', 'starter-chairs.json')

async function main() {
  const { rows } = JSON.parse(fs.readFileSync(FILE, 'utf8')) as { rows: Record<string, unknown>[] }
  const sb = supabaseAdmin()

  const { data: existing, error } = await sb.from('chairs').select('image_url').eq('is_seed', true)
  if (error) throw new Error(error.message)
  const have = new Set((existing ?? []).map(r => r.image_url))

  const fresh = rows
    .filter(r => !have.has(r.image_url))
    .map(r => ({
      ...r,
      embedding: JSON.stringify(r.embedding),
      dino_embedding: JSON.stringify(r.dino_embedding),
      is_seed: true,
    }))
  if (fresh.length > 0) {
    const { error: insErr } = await sb.from('chairs').insert(fresh)
    if (insErr) throw new Error(insErr.message)
  }
  console.log(`added ${fresh.length} starter chairs, ${rows.length - fresh.length} were already there`)
}

main().catch(err => { console.error(err); process.exit(1) })
