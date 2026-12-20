import sharp from 'sharp'
import { clipEmbedding, CLIP_DIMS } from './clip'
import { dinoEmbedding } from './dino'
import { isolateChair } from './background'
import { nsfwProbability } from './nsfw'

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

/** Bump when the steps that produce embeddings change, so old and new
 *  embeddings are never compared. Stored per chair in `embed_version`.
 *  1: CLIP + DINOv2 of the whole photo. 2: of the chair, background removed. */
export const EMBED_VERSION = 2

const ALLOWED_FORMATS = new Set(['jpeg', 'png', 'webp', 'gif', 'avif', 'tiff'])

export interface ProcessedImage {
  /** Re-encoded JPEG, max 1024px, with all metadata (EXIF, GPS) removed */
  jpeg: Buffer
  /** CLIP image embedding (512 numbers, length 1), of the chair with the
   *  background removed */
  embedding: number[]
  /** DINOv2 image embedding (384 numbers, length 1), used with CLIP for matching */
  dino: number[]
  /** CLIP embedding of the whole photo, background included (moderation) */
  photoClip: number[]
  /** Probability the photo is sexual / not safe for work (lib/nsfw.ts) */
  nsfw: number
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

  const [jpeg, decoded] = await Promise.all([
    base.clone()
      .resize(1024, 1024, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toBuffer(),
    // Up to 640px for background removal. Transparent areas become white so
    // PNG cut-outs look like product photos.
    base.clone()
      .resize(640, 640, { fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' })
      .toColourspace('srgb')
      .raw()
      .toBuffer({ resolveWithObject: true }),
  ])

  // Match on the chair, not on the grass or wall behind it
  // Moderation looks at the whole photo: what else is in it matters there
  const { width: w0, height: h0 } = decoded.info
  const nsfw = await nsfwProbability(new Uint8Array(decoded.data), w0, h0)
  const photoSide = Math.max(w0, h0)
  const photoSmall = await sharp(decoded.data, { raw: { width: w0, height: h0, channels: 3 } })
    .extend({
      top: Math.floor((photoSide - h0) / 2),
      bottom: Math.ceil((photoSide - h0) / 2),
      left: Math.floor((photoSide - w0) / 2),
      right: Math.ceil((photoSide - w0) / 2),
      background: '#ffffff',
    })
    .raw()
    .toBuffer()
    .then(sq => sharp(sq, { raw: { width: photoSide, height: photoSide, channels: 3 } }).resize(224, 224).raw().toBuffer())
  const photoClip = await clipEmbedding(new Uint8Array(photoSmall), 224, 224)

  const chair = await isolateChair(decoded.data, decoded.info.width, decoded.info.height)

  // White square around it at 224px, the size CLIP and DINOv2 look at. Square
  // so their centre crop doesn't cut off the top and bottom of a tall chair.
  const side = Math.max(chair.width, chair.height)
  // (two steps: sharp would otherwise resize before extending)
  const square = await sharp(chair.rgb, { raw: { width: chair.width, height: chair.height, channels: 3 } })
    .extend({
      top: Math.floor((side - chair.height) / 2),
      bottom: Math.ceil((side - chair.height) / 2),
      left: Math.floor((side - chair.width) / 2),
      right: Math.ceil((side - chair.width) / 2),
      background: '#ffffff',
    })
    .raw()
    .toBuffer()
  const small = await sharp(square, { raw: { width: side, height: side, channels: 3 } })
    .resize(224, 224)
    .raw()
    .toBuffer()

  const rgb = new Uint8Array(small)
  const embedding = await clipEmbedding(rgb, 224, 224)
  const dino = await dinoEmbedding(rgb, 224, 224)
  return { jpeg, embedding, dino, photoClip, nsfw, hash: hashBytes(rgb) }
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
