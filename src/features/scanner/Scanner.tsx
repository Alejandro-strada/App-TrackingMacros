import { Camera, ImagePlus, ScanLine, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { ScanEvent, ScanRequest } from '../../ai/protocol'
import { useCatalog } from '../../hooks/useCatalog'
import { useLanguage } from '../../hooks/language'
import { matchSuggestion } from '../../services/catalog'
import type { Food } from '../../types/nutrition'
import { foodName } from '../nutrition/nutrition'
import { preparePhoto } from './photo'

type Photo = { blob: Blob; url: string }
export function Scanner({ onAdd }: { onAdd: (food: Food) => void }) {
  const { t, language } = useLanguage()
  const { state: catalog } = useCatalog()
  const [photo, setPhoto] = useState<Photo>()
  const [event, setEvent] = useState<ScanEvent>()
  const [photoError, setPhotoError] = useState(false)
  const [preparing, setPreparing] = useState(false)
  const [added, setAdded] = useState<number[]>([])
  const worker = useRef<Worker | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const sequence = useRef(0)
  const choosing = useRef(false)
  const storageUrl = useRef<string | undefined>(undefined)
  const busy = event?.status === 'loading' || event?.status === 'running' || event?.status === 'fallback'

  function stop() {
    window.clearTimeout(timer.current)
    worker.current?.terminate()
    worker.current = null
  }
  useEffect(() => () => {
    sequence.current++
    window.clearTimeout(timer.current)
    worker.current?.terminate()
    if (storageUrl.current) URL.revokeObjectURL(storageUrl.current)
  }, [])

  async function choose(getPhoto: () => Promise<Blob>) {
    const request = ++sequence.current
    choosing.current = true
    setPreparing(true)
    setEvent(undefined)
    setPhotoError(false)
    setAdded([])
    try {
      const blob = await preparePhoto(await getPhoto())
      if (request !== sequence.current) return
      if (storageUrl.current) URL.revokeObjectURL(storageUrl.current)
      const url = URL.createObjectURL(blob)
      storageUrl.current = url
      setPhoto({ blob, url })
    } catch {
      if (request === sequence.current) setPhotoError(true)
    } finally {
      if (request === sequence.current) {
        choosing.current = false
        setPreparing(false)
      }
    }
  }

  function startEngine(blob: Blob, preferWasm = false) {
    const fail = () => {
      stop()
      setEvent({ status: 'error', reason: 'unavailable' })
    }
    try {
      const engine = new Worker(new URL('../../ai/workers/scan.worker.ts', import.meta.url), { type: 'module' })
      setEvent(preferWasm ? { status: 'fallback' } : { status: 'loading', backend: 'webgpu' })
      engine.onerror = fail
      engine.onmessageerror = fail
      engine.onmessage = ({ data }: MessageEvent<ScanEvent>) => {
        if (data.status === 'fallback') {
          stop()
          startEngine(blob, true)
          return
        }
        setEvent(data)
        if (data.status === 'result' || data.status === 'error') stop()
      }
      worker.current = engine
      timer.current = window.setTimeout(fail, 240_000)
      engine.postMessage({ photo: blob, preferWasm } satisfies ScanRequest)
    } catch {
      fail()
    }
  }

  return <section className="panel panel-pad scanner-panel">
    <div className={'photo-stage' + (photo ? ' has-photo' : '')}>
      {photo ? <>
        <img src={photo.url} alt={t('preview')} />
        {event?.status === 'running' && <span className="scan-line" aria-hidden="true" />}
        <button type="button" aria-label={t('changePhoto')} className="icon-button photo-remove" disabled={busy || preparing} onClick={() => {
          if (storageUrl.current) URL.revokeObjectURL(storageUrl.current)
          storageUrl.current = undefined
          setPhoto(undefined)
          setEvent(undefined)
          setPhotoError(false)
        }}><X size={20}/></button>
      </> : <>
        <span className="photo-stage-icon"><ScanLine size={34}/></span>
        <p>{t('photoFormats')}</p>
      </>}
    </div>
    <div className="scanner-actions">
      <label className="button secondary file-button"><ImagePlus size={17}/>{t('choosePhoto')}
        <input aria-label={t('choosePhoto')} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || preparing} onChange={change => {
          const file = change.target.files?.[0]
          change.target.value = ''
          if (file) void choose(async () => file)
        }}/>
      </label>
      <label className="button secondary file-button"><Camera size={17}/>{t('camera')}
        <input aria-label={t('camera')} type="file" accept="image/*" capture="environment" disabled={busy || preparing} onChange={change => {
          const file = change.target.files?.[0]
          change.target.value = ''
          if (file) void choose(async () => file)
        }}/>
      </label>
      <button type="button" className="link-button" disabled={busy || preparing} onClick={() => {
        void choose(async () => {
          const response = await fetch(import.meta.env.BASE_URL + 'images/rice-and-beans.webp')
          if (!response.ok) throw new Error('Sample unavailable')
          return response.blob()
        })
      }}>{t('useExample')}</button>
    </div>
    {preparing && <p role="status">{t('preparing')}</p>}
    {photoError && <p role="alert" className="error">{t('photoError')}</p>}
    {photo && !busy && <button type="button" className="button primary" disabled={preparing} onClick={() => { if (!choosing.current) startEngine(photo.blob) }}><ScanLine size={18}/>{t('analyze')}</button>}
    {busy && <div className="scan-status">
      <div role="status" aria-live="polite">
        <strong>{event.status === 'fallback' ? t('fallback') : t(event.status === 'loading' ? 'downloading' : 'analyzing') + ' · ' + (event.backend === 'webgpu' ? 'WebGPU' : 'WASM')}</strong>
        {event.status === 'loading' && <p>{t('firstDownload')}</p>}
      </div>
      <progress max={100} value={event.status === 'loading' ? event.percent : undefined} aria-label={t('analyzing')} />
      <button type="button" className="button secondary" onClick={() => { stop(); setEvent(undefined) }}>{t('cancel')}</button>
    </div>}
    {event?.status === 'error' && <p role="alert" className="error">{t(event.reason === 'memory' ? 'memoryError' : 'scanError')}</p>}
    {event?.status === 'result' && <div className="scan-results" data-backend={event.backend} aria-live="polite">
      <h2>{t('results')}</h2>
      <p>{t(event.labels.length ? 'review' : 'noResults')}</p>
      {event.labels.length > 0 && catalog.status === 'loading' && <p role="status">{t('loading')}</p>}
      {event.labels.length > 0 && catalog.status === 'error' && <p role="alert" className="error">{t('catalogError')}</p>}
      {catalog.status === 'ready' && event.labels.map(label => {
        const matches = matchSuggestion(catalog.entries, label)
        return <div className="suggestion" key={label}>
          <strong lang="en">{label}</strong>
          {!matches.length && <small>{t('optionMissing')}</small>}
          {matches.map(food => <button type="button" key={food.id} className="button secondary" disabled={added.includes(food.id)} onClick={() => {
            setAdded(previous => [...previous, food.id])
            onAdd(food)
          }}>{foodName(food, language)} <small>· {t(food.state)}</small></button>)}
        </div>
      })}
    </div>}
  </section>
}
