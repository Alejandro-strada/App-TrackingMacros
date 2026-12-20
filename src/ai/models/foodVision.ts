import { AutoModelForImageTextToText, AutoProcessor, env, RawImage, type ProgressCallback } from '@huggingface/transformers'
import asyncifyFactory from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs?url&no-inline'
import cpuFactory from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url&no-inline'
import { modelCache, type Backend } from '../protocol'

export const modelId = 'HuggingFaceTB/SmolVLM-256M-Instruct'
const revision = 'd039ab0d4b9311b617e8ffec1d06c8464364aeb3'

env.useBrowserCache = true
env.cacheKey = modelCache
// Some Transformers.js metadata requests use the default revision internally.
// Resolve them to the same immutable URL and cache key as the model files.
env.remotePathTemplate = '{model}/resolve/' + revision + '/'
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.numThreads = 1
  env.backends.onnx.wasm.proxy = false
  const paths = env.backends.onnx.wasm.wasmPaths
  if (paths && typeof paths !== 'string') {
    // ONNX imports the JS factory as a module. Serve it from the app cache,
    // keeping the binary on the runtime CDN for the initial download.
    const factory = String(paths.mjs).endsWith('.asyncify.mjs') ? asyncifyFactory : cpuFactory
    paths.mjs = new URL(factory, globalThis.location.href).href
  }
}

export async function loadVision(device: Backend, progress_callback: ProgressCallback) {
  // Optional model files that were absent upstream should stay optional offline.
  const offline = navigator.onLine === false
  env.allowLocalModels = offline
  env.allowRemoteModels = !offline
  const options = { revision, progress_callback, local_files_only: offline }
  const processor = await AutoProcessor.from_pretrained(modelId, options)
  const model = await AutoModelForImageTextToText.from_pretrained(modelId, {
    ...options, device, dtype: { embed_tokens: 'q8', vision_encoder: 'q4', decoder_model_merged: 'q4' },
  })
  return { processor, model }
}

export async function suggestFoods(vision: Awaited<ReturnType<typeof loadVision>>, photo: Blob) {
  const { processor, model } = vision
  const instruction = 'List the visible foods in this photo in English, separated by commas. Use short food names only. If no food, write none. Answer:'
  const prompt = processor.apply_chat_template([{ role: 'user', content: [{ type: 'image' }, { type: 'text', text: instruction }] }], { add_generation_prompt: true })
  const inputs = await processor(prompt, [await RawImage.fromBlob(photo)], { do_image_splitting: false })
  const result = await model.generate({ ...inputs, max_new_tokens: 40, do_sample: false })
  if (!('dims' in result)) throw new Error('Invalid model output')
  return processor.batch_decode(result.slice(null, [inputs.input_ids.dims[1], null]), { skip_special_tokens: true })[0] ?? ''
}
