import {
  AutoModelForImageClassification,
  AutoProcessor,
  RawImage,
  type PreTrainedModel,
  type Processor,
} from '@huggingface/transformers'
// Importing clip sets the shared model cache directory for all models
import './clip'

/**
 * NSFW photo classifier (ViT-base, 384px input), converted to ONNX.
 * 8-bit weights, ~89 MB. Apache-2.0. Labels: 0 = sfw, 1 = nsfw.
 * https://huggingface.co/AdamCodd/vit-base-nsfw-detector
 * Pinned to one revision so a change upstream can't change what is blocked.
 */
export const NSFW_MODEL_ID = 'AdamCodd/vit-base-nsfw-detector'
const NSFW_REVISION = '8587de998f441aac03fdd57a85d2e4cb808c7d64'

let loading: Promise<{ processor: Processor; model: PreTrainedModel }> | null = null

function load() {
  if (!loading) {
    loading = Promise.all([
      AutoProcessor.from_pretrained(NSFW_MODEL_ID, { revision: NSFW_REVISION }),
      AutoModelForImageClassification.from_pretrained(NSFW_MODEL_ID, { revision: NSFW_REVISION, dtype: 'q8' }),
    ])
      .then(([processor, model]) => ({ processor, model }))
      .catch(err => {
        loading = null // let the next request try again
        throw err
      })
  }
  return loading
}

/** Probability (0..1) that the photo is sexual / not safe for work.
 *  @param rgb decoded pixels of the whole photo, 3 bytes per pixel */
export async function nsfwProbability(rgb: Uint8Array, width: number, height: number): Promise<number> {
  const { processor, model } = await load()
  const image = new RawImage(new Uint8ClampedArray(rgb), width, height, 3)
  const { logits } = await model(await processor(image))
  const [sfw, nsfw] = Array.from(logits.data as Float32Array)
  const m = Math.max(sfw, nsfw)
  return Math.exp(nsfw - m) / (Math.exp(sfw - m) + Math.exp(nsfw - m))
}
