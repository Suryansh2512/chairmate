/**
 * Re-embed existing chairs with CLIP.
 *
 * Rows saved before the CLIP switch have a 128-number colour histogram (or no
 * embedding at all) and are skipped by matching. This downloads each of those
 * images again and stores a CLIP embedding for it.
 *
 * Only images in your own Supabase `chairs` bucket are processed. The seed
 * rows point at random picsum.photos pictures, not chairs, so they are left
 * alone unless you pass --all.
 *
 *   npm run backfill            (reads .env.local)
 *   npm run backfill -- --all
 */
import { supabaseAdmin } from '../lib/supabase'
import { processImage, parseEmbedding } from '../lib/analysis'

const includeAll = process.argv.includes('--all')
const PAGE = 200

async function main() {
  const sb = supabaseAdmin()
  let from = 0, done = 0, skipped = 0, failed = 0

  for (;;) {
    const { data, error } = await sb
      .from('chairs')
      .select('id,image_url,embedding')
      .order('uploaded_at', { ascending: true })
      .range(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    if (!data || data.length === 0) break
    from += data.length

    for (const row of data as { id: string; image_url: string; embedding: unknown }[]) {
      if (parseEmbedding(row.embedding)) continue // already CLIP
      const ours = row.image_url.includes('/storage/v1/object/public/chairs/')
      if (!ours && !includeAll) { skipped++; continue }

      try {
        const res = await fetch(row.image_url)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const { embedding } = await processImage(Buffer.from(await res.arrayBuffer()))
        const { error: upErr } = await sb
          .from('chairs')
          .update({ embedding: JSON.stringify(embedding) })
          .eq('id', row.id)
        if (upErr) throw new Error(upErr.message)
        done++
        console.log(`ok   ${row.id}`)
      } catch (err) {
        failed++
        console.log(`fail ${row.id}: ${err instanceof Error ? err.message : err}`)
      }
    }
  }
  console.log(`\nre-embedded ${done}, failed ${failed}, skipped ${skipped} (not in your bucket; use --all to include)`)
}

main().catch(err => { console.error(err); process.exit(1) })
