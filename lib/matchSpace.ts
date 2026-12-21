import spaceData from './clip-match-space.json'
import { CLIP_DIMS, CLIP_MODEL_ID } from './clip'

// Raw CLIP embeddings are poor for comparing chairs with each other:
//  - every chair photo shares a large common part, so any two chairs score
//    0.5 to 0.9 and the differences that matter are squeezed into the top;
//  - photo style counts a lot: two product shots on white score about 0.88
//    even when the chairs are nothing alike, so a monobloc armchair and a
//    metal-legged IKEA chair came out as a "strong resemblance".
// So before comparing, each embedding has the average chair photo taken away
// and its position on the "phone photo vs studio shot" axis removed. What is
// left is mostly about the chair itself. Built by `npm run match-space`.
// (Embeddings are of the chair with its background removed, lib/background.ts.)

const space = spaceData as { model: string; mean: number[]; style: number[] }
if (space.model !== CLIP_MODEL_ID || space.mean.length !== CLIP_DIMS || space.style.length !== CLIP_DIMS) {
  throw new Error(`clip-match-space.json does not fit ${CLIP_MODEL_ID}. Run npm run match-space.`)
}

/** Turn a stored CLIP embedding into the vector used for chair matching.
 *  Compare two of these with a plain dot product (both have length 1). */
export function matchVector(embedding: number[]): number[] {
  const v = embedding.map((x, i) => x - space.mean[i])
  let along = 0
  for (let i = 0; i < CLIP_DIMS; i++) along += v[i] * space.style[i]
  let norm = 0
  for (let i = 0; i < CLIP_DIMS; i++) {
    v[i] -= along * space.style[i]
    norm += v[i] * v[i]
  }
  norm = Math.sqrt(norm) || 1
  return v.map(x => x / norm)
}

export function dot(a: number[], b: number[]): number {
  let s = 0
  for (let i = 0; i < a.length; i++) s += a[i] * b[i]
  return s
}

// Matching blends CLIP (after the correction above) with DINOv2, half each.
// On test photos, background removed (README, "How matching works"):
//                              right kind of chair   same chair, other shot
//   CLIP alone                       67%                    83%
//   DINOv2 alone                     82%                    66%
//   half and half                    80%                    86%
const CLIP_WEIGHT = 0.5

export interface MatchFeatures { clip: number[]; dino: number[] }

/** Precompute what matching needs from a chair's two stored embeddings. */
export function matchFeatures(clip: number[], dino: number[]): MatchFeatures {
  return { clip: matchVector(clip), dino }
}

/** How alike two chairs are, roughly -0.3 (nothing alike) to 1 (same photo). */
export function chairSimilarity(a: MatchFeatures, b: MatchFeatures): number {
  return CLIP_WEIGHT * dot(a.clip, b.clip) + (1 - CLIP_WEIGHT) * dot(a.dino, b.dino)
}

// Similarity is turned into the percentage people see. Measured with the
// blended similarity above:
//   everyday photos, different kinds of chair     median 0.10
//   everyday photos, same kind of chair           median 0.22
//   best match among the 56 starter chairs        median 0.40 (p90 0.55)
//   catalog shots, same chair from another angle  median 0.66 (p90 0.81)
//   two black office chairs, both studio shots    about 0.85
// 0.05 maps to 0% and 0.85 to 100%: unrelated chairs show about 0%, a typical
// best match about 40%, the same chair about 75%, near-twins 100%.
const SCORE_FLOOR = 0.05
const SCORE_CEIL = 0.85

/** Turn a chair similarity into a 0..1 match score for display. */
export function matchScore(similarity: number): number {
  const t = (similarity - SCORE_FLOOR) / (SCORE_CEIL - SCORE_FLOOR)
  return Math.round(Math.min(1, Math.max(0, t)) * 1000) / 1000
}

function cosineSim(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0
  let d = 0, na = 0, nb = 0
  for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i] }
  return na && nb ? d / Math.sqrt(na * nb) : 0
}

// Two rows are the same photo (saved again, resized or recompressed) when
// both raw CLIP and raw DINOv2 similarity are above this. Measured on the
// live table: re-uploads of one photo score 0.98 or more on both, while the
// closest two different photos reach 0.96 on CLIP but only 0.88 on DINOv2.
export const SAME_PHOTO = 0.95

export function samePhoto(clipA: number[], dinoA: number[], clipB: number[], dinoB: number[]): boolean {
  return cosineSim(clipA, clipB) > SAME_PHOTO && cosineSim(dinoA, dinoB) > SAME_PHOTO
}

export interface Candidate<T> { row: T; clip: number[]; dino: number[] }
export type Ranked<T> = T & { similarity: number }

/** Rank stored chairs against a new photo.
 *  - Rows that are the new photo itself (uploaded before) are left out.
 *  - `ranked` is every other row, best first, with the raw blended similarity.
 *  - `top` is the best `limit` rows with repeat uploads of one photo shown once.
 *  - `repeats` is how many rows were left out as the same photo. */
export function rankMatches<T>(
  clip: number[], dino: number[], candidates: Candidate<T>[], limit = 5,
): { ranked: Ranked<T>[]; top: Ranked<T>[]; repeats: number } {
  const query = matchFeatures(clip, dino)
  const fresh = candidates.filter(c => !samePhoto(clip, dino, c.clip, c.dino))
  const scored = fresh
    .map(c => ({ c, similarity: chairSimilarity(query, matchFeatures(c.clip, c.dino)) }))
    .sort((a, b) => b.similarity - a.similarity)
  const kept: typeof scored = []
  for (const s of scored) {
    if (kept.length === limit) break
    if (!kept.some(k => samePhoto(k.c.clip, k.c.dino, s.c.clip, s.c.dino))) kept.push(s)
  }
  const out = (s: (typeof scored)[number]): Ranked<T> => ({ ...s.c.row, similarity: s.similarity })
  return { ranked: scored.map(out), top: kept.map(out), repeats: candidates.length - fresh.length }
}
