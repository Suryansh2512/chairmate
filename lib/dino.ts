import {
  AutoModel,
  AutoProcessor,
  RawImage,
  type PreTrainedModel,
  type Processor,
} from '@huggingface/transformers'
// Importing clip sets the shared model cache directory for both models
import './clip'

/** DINOv2 small, converted to ONNX. 8-bit weights, ~24 MB.
 *  CLIP knows what a chair is (good for the report and for telling a
 *  catalog chair from its twin). DINOv2 was trained only on pictures, so it
 *  pays more attention to shape and parts than to the type of photo. */
export const DINO_MODEL_ID = 'onnx-community/dinov2-small'
export const DINO_DIMS = 384

let loading: Promise<{ processor: Processor; model: PreTrainedModel }> | null = null

function load() {
  if (!loading) {
    loading = Promise.all([
      AutoProcessor.from_pretrained(DINO_MODEL_ID),
      AutoModel.from_pretrained(DINO_MODEL_ID, { dtype: 'q8' }),
    ])
      .then(([processor, model]) => ({ processor, model }))
      .catch(err => {
        loading = null // let the next request try again
        throw err
      })
  }
  return loading
}

/** DINOv2 image embedding: 384 numbers, scaled to length 1.
 *  @param rgb decoded pixels, 3 bytes per pixel (sharp raw output) */
export async function dinoEmbedding(rgb: Uint8Array, width: number, height: number): Promise<number[]> {
  const { processor, model } = await load()
  const image = new RawImage(new Uint8ClampedArray(rgb), width, height, 3)
  const { last_hidden_state } = await model(await processor(image))
  // The first token (CLS) summarises the whole picture
  const v = Array.from((last_hidden_state.data as Float32Array).subarray(0, DINO_DIMS))

  let norm = 0
  for (const x of v) norm += x * x
  norm = Math.sqrt(norm) || 1
  return v.map(x => Math.round((x / norm) * 1e5) / 1e5)
}
