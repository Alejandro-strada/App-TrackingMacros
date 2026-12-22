import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ChartNoAxesColumnIncreasing, LayoutGrid, ScanLine, Settings2, ShieldCheck } from 'lucide-react'
import { LanguageContext, useLanguage } from '../hooks/language'
import { useInstall } from '../hooks/useInstall'
import { dateKey } from '../utils/dates'
import type { Meal } from '../types/nutrition'
import type { Language } from '../services/strings'
import type { Theme } from '../features/settings/Settings'
import Dashboard from '../features/dashboard/Dashboard'

const EditorPage = lazy(() => import('./EditorPage'))
const History = lazy(() => import('../features/history/History'))
const Settings = lazy(() => import('../features/settings/Settings'))
const pages = { dashboard: LayoutGrid, scanner: ScanLine, history: ChartNoAxesColumnIncreasing, settings: Settings2 }
type Page = keyof typeof pages
type Route = Page | 'manual'
function initialRoute(): Page {
  const fragment = window.location.hash.slice(1)
  return Object.hasOwn(pages, fragment) ? fragment as Page : 'dashboard'
}
function readPref(key: string) {
  try { return localStorage.getItem('macrolens-' + key) } catch { return null }
}
function writePref(key: string, value: string) {
  try { localStorage.setItem('macrolens-' + key, value) } catch { /* Session preference still applies. */ }
}
class PageGuard extends Component<{ children: ReactNode; message: string }, { error: boolean }> {
  state = { error: false }
  static getDerivedStateFromError() { return { error: true } }
  render() {
    return this.state.error ? <p role="alert" className="error">{this.props.message}</p> : this.props.children
  }
}
export default function App() {
  const [language, setLanguage] = useState<Language>(() => readPref('language') === 'en' ? 'en' : 'es')
  const [theme, setTheme] = useState<Theme>(() => readPref('theme') === 'dark' ? 'dark' : 'light')
  useEffect(() => {
    document.documentElement.lang = language
    writePref('language', language)
  }, [language])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',
      getComputedStyle(document.documentElement).getPropertyValue('--canvas').trim())
    writePref('theme', theme)
  }, [theme])
  return <LanguageContext.Provider value={language}>
    <Shell theme={theme} onTheme={setTheme} onLanguage={setLanguage}/>
  </LanguageContext.Provider>
}

// Mount inside Suspense so the next Tab reaches a control on the destination page.
function RouteFocus({ pendingRef }: { pendingRef: { current: boolean } }) {
  useEffect(() => {
    if (!pendingRef.current) return
    pendingRef.current = false
    const main = document.getElementById('main-content')
    if (main && !main.contains(document.activeElement)) main.focus({ preventScroll: true })
  }, [pendingRef])
  return null
}

function Shell({ theme, onTheme, onLanguage }: {
  theme: Theme; onTheme: (theme: Theme) => void; onLanguage: (language: Language) => void
}) {
  const { t } = useLanguage()
  const [route, setRoute] = useState<Route>(initialRoute)
  const [date, setDate] = useState(dateKey)
  const [startBarcode, setStartBarcode] = useState(false)
  const [meal, setMeal] = useState<Meal>()
  const [back, setBack] = useState<Page>('dashboard')
  const [notice, setNotice] = useState(false)
  const install = useInstall()
  const focusPending = useRef(false)
  const canLeave = useCallback(() => !document.querySelector('form[data-dirty="true"]')
    || window.confirm(t('discard')), [t])
  useEffect(() => {
    const update = (event: HashChangeEvent) => {
      if (initialRoute() !== route && !canLeave()) {
        window.history.replaceState(null, '', event.oldURL)
        return
      }
      focusPending.current = initialRoute() !== route
      setRoute(initialRoute())
      setNotice(false)
    }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [route, canLeave])
  function navigate(page: Route, saved = false) {
    if (page !== route && !saved && !canLeave()) return
    if (page !== 'manual') window.history.pushState(null, '', '#' + page)
    focusPending.current = page !== route
    setRoute(page)
    setNotice(false)
    window.scrollTo({ top: 0 })
  }
  function edit(edited?: Meal, barcode = false) {
    setStartBarcode(barcode)
    setMeal(edited)
    setBack(route === 'history' ? 'history' : 'dashboard')
    navigate('manual')
  }
  function save(when: string) {
    setDate(when)
    navigate(route === 'manual' ? back : 'dashboard', true)
    setNotice(true)
  }
  const active = route === 'manual' ? back : route
  return <div className="app-shell">
    <a href="#main-content" className="skip-link" onClick={event => { event.preventDefault(); document.getElementById('main-content')?.focus() }}>{t('skip')}</a>
    <aside className="sidebar">
      <a className="brand" href="#dashboard" onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        navigate('dashboard')
      }}>
        <img src={import.meta.env.BASE_URL + 'icons/icon-192.png'} width="40" height="40" alt=""/>
        <span translate="no">MacroLens <em>AI</em></span>
      </a>
      <nav aria-label={t('mainNav')} className="main-nav">
        {(Object.keys(pages) as Page[]).map(page => {
          const Icon = pages[page]
          return <a key={page} href={'#' + page} aria-current={active === page ? 'page' : undefined}
            onClick={event => {
              if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
              event.preventDefault()
              navigate(page)
            }}><Icon size={20} strokeWidth={1.8}/><span>{t(page)}</span></a>
        })}
      </nav>
      <button type="button" className="local-note" onClick={() => navigate('settings')}><ShieldCheck size={16}/>{t('privacy')}</button>
    </aside>
    <main id="main-content" tabIndex={-1}>
      {notice && <p className="save-notice success" role="status">{t('saved')}</p>}
      <PageGuard key={route} message={t('storageError')}>
        <Suspense fallback={<p className="route-loading" role="status">{t('loading')}</p>}>
          <RouteFocus pendingRef={focusPending}/>
          {route === 'dashboard' && <Dashboard date={date} onDate={setDate} onScan={() => navigate('scanner')} onBarcode={() => edit(undefined, true)} onNew={() => edit()} onEdit={edit}/>}
          {route === 'history' && <History date={date} onDate={setDate} onEdit={edit}/>}
          {route === 'settings' && <Settings theme={theme} onTheme={onTheme} onLanguage={onLanguage} {...install}/>}
          {(route === 'manual' || route === 'scanner') && <EditorPage key={route + (route === 'manual' ? meal?.id ?? '' : '')}
            mode={route} startBarcode={route === 'manual' && startBarcode} date={date} meal={route === 'manual' ? meal : undefined} onSave={save} onBack={() => navigate(back)}/>}
        </Suspense>
      </PageGuard>
    </main>
  </div>
}
