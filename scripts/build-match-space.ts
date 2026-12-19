/**
 * Build lib/clip-match-space.json, the correction applied to CLIP image
 * embeddings before chairs are compared (see lib/matchSpace.ts).
 *
 * Give it folders of chair photos, each marked as everyday photos ("photo:")
 * or clean product shots on a plain background ("studio:"):
 *
 *   npm run match-space -- photo:./photos/wikimedia studio:./photos/catalog
 *
 * Use a few hundred photos of many kinds of chair. The more varied they are,
 * the better the average stands for "a chair photo in general".
 */
import fs from 'fs'
import path from 'path'
import { processImage } from '../lib/analysis'
import { CLIP_DIMS, CLIP_MODEL_ID } from '../lib/clip'

const OUT = path.join(__dirname, '..', 'lib', 'clip-match-space.json')

function imagesIn(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => {
    const p = path.join(dir, d.name)
    if (d.isDirectory()) return imagesIn(p)
    return /\.(jpe?g|png|webp)$/i.test(d.name) ? [p] : []
  })
}

function average(vs: number[][]): number[] {
  const m = new Array(CLIP_DIMS).fill(0)
  for (const v of vs) for (let i = 0; i < CLIP_DIMS; i++) m[i] += v[i] / vs.length
  return m
}

const round = (v: number[]) => v.map(x => Math.round(x * 1e5) / 1e5)

async function main() {
  const groups: Record<'photo' | 'studio', number[][]> = { photo: [], studio: [] }
  for (const arg of process.argv.slice(2)) {
    const at = arg.indexOf(':')
    const kind = arg.slice(0, at), dir = arg.slice(at + 1)
    if (at < 0 || (kind !== 'photo' && kind !== 'studio') || !dir) {
      throw new Error(`Expected photo:<folder> or studio:<folder>, got "${arg}"`)
    }
    for (const file of imagesIn(dir)) {
      try {
        groups[kind].push((await processImage(fs.readFileSync(file))).embedding)
      } catch {
        console.warn(`skipped ${file} (not a readable image)`)
      }
    }
  }
  const { photo, studio } = groups
  if (photo.length < 50 || studio.length < 20) {
    throw new Error(`Need at least 50 everyday photos and 20 studio shots, got ${photo.length} and ${studio.length}.`)
  }

  // Average of both groups, weighted equally, so neither style dominates.
  const photoMean = average(photo)
  const studioMean = average(studio)
  const mean = photoMean.map((x, i) => (x + studioMean[i]) / 2)

  // Direction from "everyday photo" to "studio shot", length 1.
  const diff = studioMean.map((x, i) => x - photoMean[i])
  const len = Math.sqrt(diff.reduce((s, x) => s + x * x, 0))
  const style = diff.map(x => x / len)

  fs.writeFileSync(OUT, JSON.stringify({
    model: CLIP_MODEL_ID,
    built_from: { photos: photo.length, studio_shots: studio.length },
    mean: round(mean),
    style: round(style),
  }) + '\n')
  console.log(`wrote ${path.relative(process.cwd(), OUT)} from ${photo.length} photos and ${studio.length} studio shots`)
}

main().catch(err => { console.error(err); process.exit(1) })
