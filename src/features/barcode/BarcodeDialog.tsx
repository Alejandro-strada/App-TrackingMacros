import { Camera, ImagePlus, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../hooks/language'
import type { Food } from '../../types/nutrition'
import { MacroValues } from '../../components/MacroValues'
import { foodName } from '../nutrition/nutrition'
import { lookup, validCode } from './product'

export function BarcodeDialog({ onAdd, onClose }: { onAdd: (food: Food) => void; onClose: () => void }) {
  const { t, language } = useLanguage()
  const dialog = useRef<HTMLDialogElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [camera, setCamera] = useState(false)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [product, setProduct] = useState<Food>()
  const [error, setError] = useState<'cameraFailed' | 'unreadable' | 'notFound' | 'lookupFailed'>()
  const request = useRef<AbortController | null>(null)

  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => { node.close(); request.current?.abort() }
  }, [])

  function update(value: string) {
    setProduct(undefined)
    setError(undefined)
    setCode(value)
  }

  useEffect(() => {
    if (!camera) return
    let stopped = false
    let stream: MediaStream | undefined
    let interval: number | undefined
    const player = video.current!
    async function start() {
      try {
        const { decode } = await import('./decode')
        if (stopped) return
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } })
        if (stopped) { stream.getTracks().forEach(track => track.stop()); return }
        player.srcObject = stream
        await player.play()
        if (stopped) return
        interval = window.setInterval(() => {
          const value = decode(player)
          if (value) { update(value); setCamera(false) }
        }, 250)
      } catch {
        if (!stopped) { setCamera(false); setError('cameraFailed') }
      }
    }
    const pause = () => { if (document.hidden) setCamera(false) }
    document.addEventListener('visibilitychange', pause)
    void start()
    return () => {
      document.removeEventListener('visibilitychange', pause)
      stopped = true
      window.clearInterval(interval)
      stream?.getTracks().forEach(track => track.stop())
      player.srcObject = null
    }
  }, [camera])

  async function read(file: File) {
    update('')
    setBusy(true)
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error()
      const { decode } = await import('./decode')
      const bitmap = await createImageBitmap(file)
      try {
        const value = decode(bitmap)
        if (value) update(value)
        else setError('unreadable')
      } finally { bitmap.close() }
    } catch { setError('unreadable') } finally { setBusy(false) }
  }

  async function search() {
    if (busy || !validCode(code)) return
    setBusy(true)
    setError(undefined)
    const controller = new AbortController()
    request.current = controller
    const timer = window.setTimeout(() => controller.abort(), 12000)
    try {
      const result = await lookup(code, controller.signal)
      if (!result) setError('notFound')
      setProduct(result)
    } catch { setError('lookupFailed') } finally {
      window.clearTimeout(timer)
      setBusy(false)
    }
  }

  return <dialog ref={dialog} className="barcode-dialog" aria-labelledby="code-title" onCancel={onClose}>
    <div className="section-heading">
      <h2 id="code-title">{t('barcode')}</h2>
      <button type="button" aria-label={t('cancel')} className="icon-button minimal" onClick={onClose}><X size={20}/></button>
    </div>
    {camera && <>
      <video ref={video} muted playsInline aria-label={t('alignCode')}/>
      <p role="status">{t('alignCode')}</p>
    </>}
    <div className="code-actions">
      <button type="button" className="button secondary" disabled={busy} onClick={() => {
        if (!camera) update('')
        setCamera(!camera)
      }}><Camera size={18}/>{t(camera ? 'stopCamera' : 'openCamera')}</button>
      {!camera && <label className="button secondary file-button"><ImagePlus size={18}/>{t('choosePhoto')}
        <input type="file" name="barcodePhoto" aria-label={t('codePhoto')} accept="image/jpeg,image/png,image/webp" disabled={busy}
          onChange={event => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void read(file)
          }}/>
      </label>}
    </div>
    {!camera && <form onSubmit={event => { event.preventDefault(); void search() }}>
      <label>{t('enterCode')}
        <input name="barcode" type="text" autoComplete="off" inputMode="numeric" placeholder="EAN / UPC" disabled={busy}
          value={code} onChange={e => update(e.target.value.replace(/[\s-]/g, ''))}/>
      </label>
      {code && !validCode(code) && <p>{t('invalidCode')}</p>}
      <p>{t('codePrivacy')}</p>
      {error && <p role="alert" className="error">{t(error)}</p>}
      {product ? <>
        <div className="product-result" role="status">
          <strong>{foodName(product, language)}</strong>
          <p>Open Food Facts · {t('perHundred')}</p>
          <MacroValues values={product.per100}/>
        </div>
        <button type="button" className="button primary full" onClick={() => onAdd(product)}>{t('addProduct')}</button>
      </> : <button type="submit" className="button primary full" disabled={busy || !validCode(code)}>
        <Search size={18}/>{t(busy ? 'loading' : 'findProduct')}
      </button>}
    </form>}
  </dialog>
}
