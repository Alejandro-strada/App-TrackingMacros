/// <reference lib="webworker" />
import { loadVision, suggestFoods } from '../models/foodVision'
import { parseLabels } from '../parse'
import type { Backend, ScanEvent, ScanRequest } from '../protocol'

const scope = self as unknown as DedicatedWorkerGlobalScope
const weightBytes = 178733712
let active = false
function report(event: ScanEvent) {
  scope.postMessage(event)
}

async function tryBackend(photo: Blob, backend: Backend) {
  const files = new Map<string, number>()
  report({ status: 'loading', backend })
  const engine = await loadVision(backend, event => {
    if (event.status === 'progress' && event.file.endsWith('.onnx')) {
      files.set(event.file, event.loaded)
      const bytes = [...files.values()].reduce((sum, size) => sum + size, 0)
      report({ status: 'loading', backend, percent: Math.min(100, Math.floor(bytes / weightBytes * 100)) })
    }
  })
  report({ status: 'running', backend })
  const labels = parseLabels(await suggestFoods(engine, photo))
  report({ status: 'result', backend, labels })
}
scope.onmessage = async ({ data }: MessageEvent<ScanRequest>) => {
  if (active || !(data.photo instanceof Blob) || data.photo.size > 2_000_000 || data.photo.type !== 'image/jpeg') return
  active = true
  try {
    const adapter = data.preferWasm ? null : await scope.navigator.gpu?.requestAdapter().catch(() => null)
    if (adapter) {
      try {
        await tryBackend(data.photo, 'webgpu')
        return
      } catch {
        report({ status: 'fallback' })
        return
      }
    }
    await tryBackend(data.photo, 'wasm')
  } catch (error) {
    report({ status: 'error', reason: /memory|allocation|out of resources/i.test(String(error)) ? 'memory' : 'unavailable' })
  } finally {
    active = false
  }
}
