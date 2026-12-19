import os from 'os'
import path from 'path'
import {
  AutoProcessor,
  CLIPVisionModelWithProjection,
  RawImage,
  env,
  type PreTrainedModel,
  type Processor,
} from '@huggingface/transformers'

/** Open CLIP model (ViT-B/32), converted to ONNX. 8-bit weights, ~89 MB. */
export const CLIP_MODEL_ID = 'Xenova/clip-vit-base-patch32'
export const CLIP_DIMS = 512

// Serverless file systems are read-only except the temp dir, so the model is
// cached there. It is downloaded from Hugging Face on the first request of a
// cold instance and reused for every request after that.
env.cacheDir = process.env.CLIP_CACHE_DIR || path.join(os.tmpdir(), 'chairmate-models')
env.allowLocalModels = false

let loading: Promise<{ processor: Processor; model: PreTrainedModel }> | null = null

function load() {
  if (!loading) {
    loading = Promise.all([
      AutoProcessor.from_pretrained(CLIP_MODEL_ID),
      CLIPVisionModelWithProjection.from_pretrained(CLIP_MODEL_ID, { dtype: 'q8' }),
    ])
      .then(([processor, model]) => ({ processor, model }))
      .catch(err => {
        loading = null // let the next request try again
        throw err
      })
  }
  return loading
}

/** CLIP image embedding: 512 numbers, scaled to length 1.
 *  Photos of similar-looking chairs (shape, style, material) land close
 *  together, whatever the background or lighting.
 *  @param rgb decoded pixels, 3 bytes per pixel (sharp raw output) */
export async function clipEmbedding(rgb: Uint8Array, width: number, height: number): Promise<number[]> {
  const { processor, model } = await load()
  const image = new RawImage(new Uint8ClampedArray(rgb), width, height, 3)
  const inputs = await processor(image)
  const { image_embeds } = await model(inputs)
  const v = Array.from(image_embeds.data as Float32Array)

  let norm = 0
  for (const x of v) norm += x * x
  norm = Math.sqrt(norm) || 1
  // 5 decimals keeps the stored JSON small without changing the ranking
  return v.map(x => Math.round((x / norm) * 1e5) / 1e5)
}
