import sharp from 'sharp'
import {
  CHAIR_TYPES, LIKELY_OWNERS, ERAS, SCI_NAMES,
} from './types'

/** FNV-1a hash of a byte array (first 2000 bytes) */
export function hashBytes(bytes: Uint8Array): number {
  let h = 2166136261
  const limit = Math.min(bytes.length, 2000)
  for (let i = 0; i < limit; i++) {
    h ^= bytes[i]
    h = (h * 16777619) >>> 0
  }
  return h
}

/** Generate a 128-dim color histogram embedding from decoded RGB pixels
 *  (3 bytes per pixel, as produced by sharp's raw() output).
 *  32 bins each for R, G, B channels + 32 luminance bins.
 *  This is the MVP similarity approach: it matches by colour, not shape.
 */
export function colorHistogram(rgb: Uint8Array): number[] {
  const BINS = 32
  const r = new Float32Array(BINS)
  const g = new Float32Array(BINS)
  const b = new Float32Array(BINS)
  const l = new Float32Array(BINS)
  let count = 0

  for (let i = 0; i + 2 < rgb.length; i += 3) {
    const rv = rgb[i]
    const gv = rgb[i + 1]
    const bv = rgb[i + 2]
    r[(rv * BINS) >> 8]++
    g[(gv * BINS) >> 8]++
    b[(bv * BINS) >> 8]++
    const lv = Math.min(255, Math.round(0.299 * rv + 0.587 * gv + 0.114 * bv))
    l[(lv * BINS) >> 8]++
    count++
  }

  if (count === 0) return new Array(128).fill(0)

  const out: number[] = []
  for (const arr of [r, g, b, l]) {
    for (let i = 0; i < BINS; i++) out.push(arr[i] / count)
  }
  return out
}

export class InvalidImageError extends Error {}

const ALLOWED_FORMATS = new Set(['jpeg', 'png', 'webp', 'gif', 'avif', 'tiff'])

export interface ProcessedImage {
  /** Re-encoded JPEG, max 1024px, with all metadata (EXIF, GPS) removed */
  jpeg: Buffer
  embedding: number[]
  hash: number
}

/** Decode, validate and normalise an uploaded image.
 *  Throws InvalidImageError if the bytes are not a supported image. */
export async function processImage(input: Buffer): Promise<ProcessedImage> {
  let format: string | undefined
  try {
    format = (await sharp(input).metadata()).format
  } catch {
    throw new InvalidImageError('That file is not a readable image.')
  }
  if (!format || !ALLOWED_FORMATS.has(format)) {
    throw new InvalidImageError('Unsupported image format. Use JPG, PNG or WEBP.')
  }

  // rotate() applies the EXIF orientation before metadata is dropped
  const base = sharp(input, { limitInputPixels: 50_000_000 }).rotate()

  const [jpeg, pixels] = await Promise.all([
    base.clone()
      .resize(1024, 1024, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toBuffer(),
    base.clone()
      .resize(64, 64, { fit: 'fill' })
      .removeAlpha()
      .toColourspace('srgb')
      .raw()
      .toBuffer(),
  ])

  const rgb = new Uint8Array(pixels)
  return { jpeg, embedding: colorHistogram(rgb), hash: hashBytes(rgb) }
}

/** Parse a stored embedding; returns null if missing or malformed */
export function parseEmbedding(raw: unknown): number[] | null {
  let v: unknown = raw
  if (typeof raw === 'string') {
    try { v = JSON.parse(raw) } catch { return null }
  }
  if (!Array.isArray(v) || v.length !== 128) return null
  if (!v.every(x => typeof x === 'number' && Number.isFinite(x))) return null
  return v as number[]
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
