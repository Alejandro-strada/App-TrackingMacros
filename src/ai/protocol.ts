export const modelCache = 'macrolens-model-v1'
export type Backend = 'webgpu' | 'wasm'
export type ScanRequest = { photo: Blob; preferWasm?: boolean }
export type ScanEvent =
  | { status: 'loading'; backend: Backend; percent?: number }
  | { status: 'fallback' }
  | { status: 'running'; backend: Backend }
  | { status: 'result'; backend: Backend; labels: string[] }
  | { status: 'error'; reason: 'memory' | 'unavailable' }
