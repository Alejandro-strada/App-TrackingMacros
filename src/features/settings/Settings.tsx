import { Download, HardDrive, Languages, MonitorUp, Shield, Sun, Trash2, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import { modelCache } from '../../ai/protocol'
import { db } from '../../database/diary'
import { useLanguage } from '../../hooks/language'
import { exportDiary, restoreDiary } from '../../services/backup'
import type { Language } from '../../services/strings'

export type Theme = 'light' | 'dark'
export default function Settings({ theme, onTheme, onLanguage, installed, install }: {
  theme: Theme; onTheme: (theme: Theme) => void; onLanguage: (language: Language) => void
  installed: boolean; install?: () => Promise<void>
}) {
  const { t, language, locale } = useLanguage()
  const [usage, setUsage] = useState<number>()
  const [status, setStatus] = useState('')
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  async function updateUsage() {
    try { setUsage((await navigator.storage?.estimate())?.usage) } catch { /* Estimation is optional. */ }
  }
  useEffect(() => {
    void navigator.storage?.estimate().then(value => setUsage(value.usage)).catch(() => undefined)
  }, [])
  async function perform(action: () => Promise<string | void>) {
    setFailed(false)
    setStatus('')
    setBusy(true)
    try {
      const message = await action()
      if (message) setStatus(message)
      await updateUsage()
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }
  return <div className="page">
    <header className="page-heading"><h1>{t('settings')}</h1></header>
    <div className="settings-grid">
      <section className="panel panel-pad">
        <h2><Languages size={19}/>{t('language')}</h2>
        <div className="segmented">
          <button type="button" aria-pressed={language === 'es'} onClick={() => onLanguage('es')} lang="es">Español</button>
          <button type="button" aria-pressed={language === 'en'} onClick={() => onLanguage('en')} lang="en">English</button>
        </div>
      </section>
      <section className="panel panel-pad">
        <h2><Sun size={19}/>{t('appearance')}</h2>
        <div className="segmented">
          <button type="button" aria-pressed={theme === 'light'} onClick={() => onTheme('light')}>{t('light')}</button>
          <button type="button" aria-pressed={theme === 'dark'} onClick={() => onTheme('dark')}>{t('dark')}</button>
        </div>
      </section>
      <section className="panel panel-pad settings-storage">
        <h2><HardDrive size={19}/>{t('storage')}</h2>
        <p>{t('storageNote')}</p>
        {usage !== undefined && <p>{t('usage')} · {new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(usage / 1_000_000)} MB</p>}
        <div className="settings-actions">
          <button type="button" className="button secondary" disabled={busy} onClick={() => { void perform(() => exportDiary('csv')) }}><Download size={17}/>{t('exportCsv')}</button>
          <button type="button" className="button secondary" disabled={busy} onClick={() => { void perform(() => exportDiary('json')) }}><Download size={17}/>{t('exportJson')}</button>
          <label className="button secondary file-button"><Upload size={17}/>{t('importJson')}
            <input name="backup" type="file" accept=".json,application/json" disabled={busy} aria-label={t('importJson')} onChange={event => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void perform(async () => t('restored') + ' · ' + await restoreDiary(file))
            }}/>
          </label>
        </div>
        <p className="muted">{t('restoreHelp')}</p>
        <div className="settings-actions">
          <button type="button" className="button secondary" disabled={busy} onClick={() => { void perform(async () => {
            await caches.delete(modelCache)
            return t('modelCleared')
          }) }}>{t('clearModel')}</button>
          <button type="button" className="button danger" disabled={busy} onClick={() => {
            if (window.confirm(t('confirmClear'))) void perform(async () => { await db.meals.clear(); return t('cleared') })
          }}><Trash2 size={17}/>{t('clearDiary')}</button>
        </div>
        {status && <p role="status" className="success">{status}</p>}
        {failed && <p role="alert" className="error">{t('genericError')}</p>}
      </section>
      <section className="panel panel-pad">
        <h2><MonitorUp size={19}/>{t('install')}</h2>
        {install && !installed ? <button type="button" className="button primary" onClick={() => { void perform(install) }}>{t('install')}</button>
          : <p>{t(installed ? 'installed' : 'installHelp')}</p>}
      </section>
      <section className="panel panel-pad">
        <h2><Shield size={19}/>{t('privacy')}</h2>
        <p>{t('privacyNote')}</p>
      </section>
    </div>
  </div>
}
