import fs from 'fs'
import path from 'path'
import * as ort from 'onnxruntime-node'
import sharp from 'sharp'
import { env } from '@huggingface/transformers'
// Importing clip sets the shared model cache directory
import './clip'

// Background removal before matching.
//
// CLIP and DINOv2 look at the whole photo, so a white chair on grass matched
// a wooden chair on grass. Tested on 100 catalog photos of 32 armchairs, each
// pasted onto one of 6 garden, street and room backgrounds: without this step
// the same chair was the top match 2% of the time (photos matched by
// background); with it, 65%.
//
// Model: IS-Net general use (DIS), 8-bit weights, ~44 MB, MIT licence.
// About 1.4 s per photo on one CPU core.
const MODEL_URL =
  'https://huggingface.co/xrds/isnet-general-onnx-int8/resolve/' +
  '71eff2372ec9c8edbc6ca637ded591423d23b65a/onnx/model_quantized.onnx'
const INPUT = 640 // trained at 1024; 640 is ~3x faster and cut out as well in tests

let loading: Promise<ort.InferenceSession> | null = null

async function download(file: string) {
  const res = await fetch(MODEL_URL)
  if (!res.ok) throw new Error(`Background model download failed: HTTP ${res.status}`)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.part`
  fs.writeFileSync(tmp, Buffer.from(await res.arrayBuffer()))
  fs.renameSync(tmp, file)
}

function load() {
  if (!loading) {
    const file = path.join(env.cacheDir as string, 'isnet-general-int8', 'model_quantized.onnx')
    loading = (fs.existsSync(file) ? Promise.resolve() : download(file))
      .then(() => ort.InferenceSession.create(file, { logSeverityLevel: 3 }))
      .catch(err => {
        loading = null // let the next request try again
        throw err
      })
  }
  return loading
}

/** Foreground mask, 0..255 per pixel, same size as the image.
 *  @param rgb decoded pixels, 3 bytes per pixel */
async function foregroundMask(rgb: Buffer, width: number, height: number): Promise<Buffer> {
  const session = await load()
  const px = await sharp(rgb, { raw: { width, height, channels: 3 } })
    .resize(INPUT, INPUT, { fit: 'fill' })
    .raw()
    .toBuffer()
  // IS-Net expects (pixel - 128) / 256, channels first
  const plane = INPUT * INPUT
  const x = new Float32Array(3 * plane)
  for (let i = 0; i < plane; i++) {
    for (let c = 0; c < 3; c++) x[c * plane + i] = (px[i * 3 + c] - 128) / 256
  }
  const out = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, INPUT, INPUT]) })
  const prob = out[session.outputNames[0]].data as Float32Array
  const small = Buffer.alloc(plane)
  for (let i = 0; i < plane; i++) small[i] = Math.round(Math.min(1, Math.max(0, prob[i])) * 255)
  return sharp(small, { raw: { width: INPUT, height: INPUT, channels: 1 } })
    .resize(width, height, { fit: 'fill' })
    .extractChannel(0)
    .raw()
    .toBuffer()
}

/** The chair alone: background painted white, cropped to the chair with a
 *  small margin. If no clear object is found, the photo is returned as is.
 *  @param rgb decoded pixels, 3 bytes per pixel */
export async function isolateChair(rgb: Buffer, width: number, height: number) {
  const alpha = await foregroundMask(rgb, width, height)

  let x0 = width, y0 = height, x1 = -1, y1 = -1, kept = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (alpha[y * width + x] > 128) {
        kept++
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
    }
  }
  // Under 1% of the picture: the model found nothing to cut out
  if (kept < 0.01 * width * height) return { rgb, width, height, isolated: false }

  const out = Buffer.alloc(rgb.length)
  for (let i = 0; i < width * height; i++) {
    const a = alpha[i] / 255
    for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.round(rgb[i * 3 + c] * a + 255 * (1 - a))
  }
  const pad = Math.round(0.08 * Math.max(x1 - x0, y1 - y0))
  const left = Math.max(0, x0 - pad)
  const top = Math.max(0, y0 - pad)
  const w = Math.min(width, x1 + pad + 1) - left
  const h = Math.min(height, y1 + pad + 1) - top
  const cropped = await sharp(out, { raw: { width, height, channels: 3 } })
    .extract({ left, top, width: w, height: h })
    .raw()
    .toBuffer()
  return { rgb: cropped, width: w, height: h, isolated: true }
}
