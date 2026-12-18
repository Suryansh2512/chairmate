import sharp from 'sharp'
import { clipEmbedding, CLIP_DIMS } from './clip'
import { dinoEmbedding } from './dino'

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
  /** DINOv2 image embedding (384 numbers, length 1), used with CLIP for matching */
  dino: number[]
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
    // Shortest side 224px: the size CLIP and DINOv2 look at. Transparent areas become
    // white so PNG cut-outs look like product photos.
    base.clone()
      .resize(224, 224, { fit: 'outside' })
      .flatten({ background: '#ffffff' })
      .toColourspace('srgb')
      .raw()
      .toBuffer({ resolveWithObject: true }),
  ])

  const rgb = new Uint8Array(small.data)
  const { width, height } = small.info
  const embedding = await clipEmbedding(rgb, width, height)
  const dino = await dinoEmbedding(rgb, width, height)
  return { jpeg, embedding, dino, hash: hashBytes(rgb) }
}

/** Parse a stored embedding; returns null if missing or malformed */
export function parseEmbedding(raw: unknown, dims: number = CLIP_DIMS): number[] | null {
  let v: unknown = raw
  if (typeof raw === 'string') {
    try { v = JSON.parse(raw) } catch { return null }
  }
  if (!Array.isArray(v) || v.length !== dims) return null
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
