/**
 * Precompute CLIP text embeddings for every prompt in lib/reportPrompts.ts.
 *
 * The chair report compares each photo against these descriptions. Doing the
 * text side once, here, means the server only ever loads the image model.
 *
 *   npm run text-embeddings
 */
import fs from 'fs'
import path from 'path'
import { AutoTokenizer, CLIPTextModelWithProjection } from '@huggingface/transformers'
import { CLIP_MODEL_ID } from '../lib/clip'
import { allPrompts, promptText } from '../lib/reportPrompts'

const OUT = path.join(__dirname, '..', 'lib', 'clip-text-embeddings.json')

async function main() {
  const prompts = allPrompts()
  const tokenizer = await AutoTokenizer.from_pretrained(CLIP_MODEL_ID)
  // Full precision: this runs once on a developer machine, so size doesn't matter
  const model = await CLIPTextModelWithProjection.from_pretrained(CLIP_MODEL_ID, { dtype: 'fp32' })

  const inputs = tokenizer(prompts.map(promptText), { padding: true, truncation: true })
  const { text_embeds } = await model(inputs)
  const [n, dims] = text_embeds.dims as [number, number]
  const data = text_embeds.data as Float32Array

  const embeddings: Record<string, number[]> = {}
  for (let i = 0; i < n; i++) {
    const v = Array.from(data.subarray(i * dims, (i + 1) * dims))
    const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1
    embeddings[prompts[i]] = v.map(x => Math.round((x / norm) * 1e5) / 1e5)
  }

  fs.writeFileSync(OUT, JSON.stringify({ model: CLIP_MODEL_ID, template: promptText('{}'), embeddings }) + '\n')
  console.log(`wrote ${n} prompt embeddings (${dims} dims) to ${path.relative(process.cwd(), OUT)}`)
}

main().catch(err => { console.error(err); process.exit(1) })
