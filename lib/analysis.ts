import {
  CHAIR_TYPES, LIKELY_OWNERS, ERAS, SCI_NAMES,
} from './types'

/** Simple hash from a byte array (first 2000 bytes) */
export function hashBytes(bytes: Uint8Array): number {
  let h = 2166136261
  const limit = Math.min(bytes.length, 2000)
  for (let i = 0; i < limit; i++) {
    h ^= bytes[i]
    h = (h * 16777619) >>> 0
  }
  return h
}

/** Generate a 128-dim color histogram embedding from raw image bytes.
 *  32 bins each for R, G, B channels + 32 luminance bins.
 *  This is the MVP similarity approach — upgrade to CLIP later.
 */
export function colorHistogram(bytes: Uint8Array): number[] {
  const BINS = 32
  const r = new Float32Array(BINS)
  const g = new Float32Array(BINS)
  const b = new Float32Array(BINS)
  const l = new Float32Array(BINS)
  let count = 0

  // Sample every 4th pixel group
  for (let i = 0; i + 2 < bytes.length; i += 4) {
    const rv = bytes[i]
    const gv = bytes[i + 1]
    const bv = bytes[i + 2]
    r[Math.floor(rv * BINS / 256)]++
    g[Math.floor(gv * BINS / 256)]++
    b[Math.floor(bv * BINS / 256)]++
    const lv = Math.round(0.299 * rv + 0.587 * gv + 0.114 * bv)
    l[Math.floor(lv * BINS / 256)]++
    count++
  }

  if (count === 0) return new Array(128).fill(0)

  const out: number[] = []
  for (const arr of [r, g, b, l]) {
    for (let i = 0; i < BINS; i++) out.push(arr[i] / count)
  }
  return out
}

export function cosine(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0
  let dot = 0, na = 0, nb = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    na  += a[i] * a[i]
    nb  += b[i] * b[i]
  }
  return na === 0 || nb === 0 ? 0 : dot / (Math.sqrt(na) * Math.sqrt(nb))
}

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

/** Deterministic "analysis" seeded from the image hash */
export function analyzeFromHash(hash: number): ChairAnalysis {
  const s = Math.abs(hash)
  return {
    chair_type:       CHAIR_TYPES[s % CHAIR_TYPES.length],
    rarity_score:     20 + (s % 79),
    structural_score: 30 + ((s >> 4) % 64),
    emotional_score:  10 + ((s >> 8) % 84),
    student_prob:     25 + ((s >> 12) % 69),
    era:              ERAS[s % ERAS.length],
    scientific_name:  SCI_NAMES[s % SCI_NAMES.length],
    likely_owner:     LIKELY_OWNERS[(s >> 3) % LIKELY_OWNERS.length],
  }
}
