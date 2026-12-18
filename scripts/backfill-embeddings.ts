/**
 * Re-embed existing chairs.
 *
 * Matching needs two embeddings per chair: CLIP (`embedding`) and DINOv2
 * (`dino_embedding`). Rows saved by older versions lack one or both and are
 * skipped by matching. This downloads each of those images again and stores
 * both embeddings.
 *
 * Only images in your own Supabase `chairs` bucket are processed, unless you
 * pass --all (for rows whose image lives elsewhere).
 *
 *   npm run backfill            (reads .env.local)
 *   npm run backfill -- --all
 */
import { supabaseAdmin } from '../lib/supabase'
import { processImage, parseEmbedding } from '../lib/analysis'
import { DINO_DIMS } from '../lib/dino'

const includeAll = process.argv.includes('--all')
const PAGE = 200

async function main() {
  const sb = supabaseAdmin()
  let from = 0, done = 0, skipped = 0, failed = 0

  for (;;) {
    const { data, error } = await sb
      .from('chairs')
      .select('id,image_url,embedding,dino_embedding')
      .order('uploaded_at', { ascending: true })
      .range(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    if (!data || data.length === 0) break
    from += data.length

    for (const row of data as { id: string; image_url: string; embedding: unknown; dino_embedding: unknown }[]) {
      if (parseEmbedding(row.embedding) && parseEmbedding(row.dino_embedding, DINO_DIMS)) continue // up to date
      const ours = row.image_url.includes('/storage/v1/object/public/chairs/')
      if (!ours && !includeAll) { skipped++; continue }

      try {
        const res = await fetch(row.image_url)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const { embedding, dino } = await processImage(Buffer.from(await res.arrayBuffer()))
        const { error: upErr } = await sb
          .from('chairs')
          .update({ embedding: JSON.stringify(embedding), dino_embedding: JSON.stringify(dino) })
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
