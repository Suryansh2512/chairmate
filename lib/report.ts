import textData from './clip-text-embeddings.json'
import { CLIP_MODEL_ID } from './clip'
import {
  CHAIR_TYPE_DEFS, ERA_DEFS, OWNER_DEFS, SCALE_DEFS, allPrompts,
  type LabelDef,
} from './reportPrompts'

export interface ChairAnalysis {
  chair_type: string
  rarity_score: number
  structural_score: number
  emotional_score: number
  student_prob: number
  era: string
  scientific_name: string
  likely_owner: string
}

// ── Stored text embeddings ────────────────────────────────────
const stored = textData as { model: string; embeddings: Record<string, number[]> }
if (stored.model !== CLIP_MODEL_ID) {
  throw new Error(`clip-text-embeddings.json is for ${stored.model}, not ${CLIP_MODEL_ID}. Run npm run text-embeddings.`)
}
const missing = allPrompts().filter(p => !stored.embeddings[p])
if (missing.length > 0) {
  throw new Error(`No text embedding for: ${missing.join(', ')}. Run npm run text-embeddings.`)
}

function dot(a: number[], b: number[]) {
  let s = 0
  for (let i = 0; i < a.length; i++) s += a[i] * b[i]
  return s
}

/** One vector for a group of prompts: their average, scaled to length 1 */
function groupVector(prompts: string[]): number[] {
  const out = new Array(stored.embeddings[prompts[0]].length).fill(0)
  for (const p of prompts) stored.embeddings[p].forEach((x, i) => { out[i] += x })
  const norm = Math.sqrt(dot(out, out)) || 1
  return out.map(x => x / norm)
}

function softmax(xs: number[]) {
  const m = Math.max(...xs)
  const e = xs.map(x => Math.exp(x - m))
  const sum = e.reduce((a, b) => a + b, 0)
  return e.map(x => x / sum)
}

// CLIP's own temperature for choosing between labels
const PICK_SCALE = 100
// Softer for the 0-100 scores. With 100, almost every photo lands at 2 or 98;
// with this, typical photos spread across the range. Set from test photos.
const SCORE_SCALE = 40

const typeVecs = CHAIR_TYPE_DEFS.map(d => groupVector(d.prompts))
const eraVecs = ERA_DEFS.map(d => groupVector(d.prompts))
const ownerVecs = OWNER_DEFS.map(d => groupVector(d.prompts))
const scaleVecs = Object.fromEntries(
  Object.entries(SCALE_DEFS).map(([k, d]) => [k, [groupVector(d.high), groupVector(d.low)]]),
) as Record<keyof typeof SCALE_DEFS, [number[], number[]]>

/** Which label fits the photo best, and how sure CLIP is (0..1) */
export function pick<T extends LabelDef>(image: number[], defs: T[], vecs: number[][]) {
  const probs = softmax(vecs.map(v => PICK_SCALE * dot(image, v)))
  let best = 0
  for (let i = 1; i < probs.length; i++) if (probs[i] > probs[best]) best = i
  return { def: defs[best], prob: probs[best], probs }
}

/** 0..100: how much more the photo matches the `high` side than the `low` side */
export function scale(image: number[], which: keyof typeof SCALE_DEFS): number {
  const [hi, lo] = scaleVecs[which]
  const p = softmax([SCORE_SCALE * dot(image, hi), SCORE_SCALE * dot(image, lo)])[0]
  return Math.min(99, Math.max(1, Math.round(p * 100)))
}

/**
 * Build the chair report from the photo's CLIP embedding.
 *
 * Rarity is CLIP's guess at how ordinary the chair looks. Counting lookalikes
 * in the registry was tried and dropped: in real-world photos two chairs of
 * the same kind score only ~0.03 higher than two different kinds, so the
 * count was mostly noise.
 */
export function buildReport(image: number[]): ChairAnalysis {
  const type = pick(image, CHAIR_TYPE_DEFS, typeVecs).def

  // rarity_score is really "commonness": rarityLabel() calls 90+ "Extremely Common"
  const rarity = scale(image, 'common')

  return {
    chair_type:       type.label,
    scientific_name:  type.scientific_name,
    era:              pick(image, ERA_DEFS, eraVecs).def.label,
    likely_owner:     pick(image, OWNER_DEFS, ownerVecs).def.label,
    student_prob:     scale(image, 'student'),
    structural_score: scale(image, 'structural'),
    emotional_score:  scale(image, 'emotional'),
    rarity_score:     rarity,
  }
}

// Exported for tests and tuning
export const _internal = { typeVecs, eraVecs, ownerVecs, scaleVecs, dot }
