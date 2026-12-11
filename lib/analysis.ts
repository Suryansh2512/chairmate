import sharp from 'sharp'
import { clipEmbedding, CLIP_DIMS } from './clip'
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

export class InvalidImageError extends Error {}

const ALLOWED_FORMATS = new Set(['jpeg', 'png', 'webp', 'gif', 'avif', 'tiff'])

export interface ProcessedImage {
  /** Re-encoded JPEG, max 1024px, with all metadata (EXIF, GPS) removed */
  jpeg: Buffer
  /** CLIP image embedding (512 numbers, length 1) */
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

  const [jpeg, small] = await Promise.all([
    base.clone()
      .resize(1024, 1024, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toBuffer(),
    // Shortest side 224px: the size CLIP looks at. Transparent areas become
    // white so PNG cut-outs look like product photos.
    base.clone()
      .resize(224, 224, { fit: 'outside' })
      .flatten({ background: '#ffffff' })
      .toColourspace('srgb')
      .raw()
      .toBuffer({ resolveWithObject: true }),
  ])

  const rgb = new Uint8Array(small.data)
  const embedding = await clipEmbedding(rgb, small.info.width, small.info.height)
  return { jpeg, embedding, hash: hashBytes(rgb) }
}

/** Parse a stored embedding; returns null if missing or malformed */
export function parseEmbedding(raw: unknown): number[] | null {
  let v: unknown = raw
  if (typeof raw === 'string') {
    try { v = JSON.parse(raw) } catch { return null }
  }
  if (!Array.isArray(v) || v.length !== CLIP_DIMS) return null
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
