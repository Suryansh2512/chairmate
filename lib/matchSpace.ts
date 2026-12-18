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
