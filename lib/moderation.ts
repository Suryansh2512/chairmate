import textData from './clip-text-embeddings.json'
import { MODERATION_DEFS } from './reportPrompts'

/**
 * Decides whether an upload may go in the public registry.
 *
 * - Sexual content: a dedicated classifier (lib/nsfw.ts).
 * - Gore and hate symbols: CLIP of the whole photo against MODERATION_DEFS.violent.
 * - Not a chair: CLIP of the whole photo, chair descriptions against other things.
 *
 * Measured on 836 test photos (README, "Moderation"): the NSFW model flagged
 * both nude photos and 2 suggestive photos of people, and no plain chairs.
 * The chair check turned away 2% of everyday chair photos and let through
 * 11% of other photos (mostly selfies and portraits). It is a filter, not a
 * guarantee.
 */
export const NSFW_MIN = 0.8
export const VIOLENT_MIN = 0.5
// log(chair / other) below this means "not a chair"
export const CHAIR_LOG_RATIO_MIN = -0.5

const stored = (textData as { embeddings: Record<string, number[]> }).embeddings
function vecs(prompts: string[]) {
  return prompts.map(p => {
    const v = stored[p]
    if (!v) throw new Error(`No text embedding for "${p}". Run npm run text-embeddings.`)
    return v
  })
}
const chairVecs = vecs(MODERATION_DEFS.chair)
const otherVecs = vecs(MODERATION_DEFS.other)
const violentVecs = vecs(MODERATION_DEFS.violent)

const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0)
/** sum of exp(100 * similarity), shifted by m to avoid overflow */
const mass = (image: number[], vs: number[][], m: number) => vs.reduce((s, v) => s + Math.exp(100 * dot(image, v) - m), 0)

export function moderationScores(photoClip: number[]) {
  const m = 100 * Math.max(...[...chairVecs, ...otherVecs, ...violentVecs].map(v => dot(photoClip, v)))
  const chair = mass(photoClip, chairVecs, m)
  const other = mass(photoClip, otherVecs, m)
  const violent = mass(photoClip, violentVecs, m)
  return {
    chairLogRatio: Math.log(chair / other),
    violentShare: violent / (chair + other + violent),
  }
}

export type Verdict = 'ok' | 'not_chair' | 'unsafe'

/** @param photoClip CLIP embedding of the whole photo (not the cut-out chair)
 *  @param nsfw probability from lib/nsfw.ts */
export function moderate(photoClip: number[], nsfw: number): Verdict {
  if (nsfw >= NSFW_MIN) return 'unsafe'
  const s = moderationScores(photoClip)
  if (s.violentShare >= VIOLENT_MIN) return 'unsafe'
  if (s.chairLogRatio < CHAIR_LOG_RATIO_MIN) return 'not_chair'
  return 'ok'
}
