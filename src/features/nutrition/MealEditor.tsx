import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { BarcodeDialog } from '../barcode/BarcodeDialog'
import { QuickFoods } from './QuickFoods'
import { Barcode, ExternalLink, Plus, Search, Trash2 } from 'lucide-react'
import { saveMeal } from '../../database/diary'
import { MacroValues } from '../../components/MacroValues'
import { useCatalog } from '../../hooks/useCatalog'
import { useLanguage } from '../../hooks/language'
import { Scanner } from '../scanner/Scanner'
import type { ScanEvent } from '../../ai/protocol'
import { matchSuggestion, searchFoods } from '../../services/catalog'
import { mealKinds, type Food, type Meal, type MealKind } from '../../types/nutrition'
import { foodName, foodSource, maxGrams, sumNutrition, validGrams } from './nutrition'

type DraftItem = { id: string; food: Food; grams: string; label?: string; options?: Food[] }
export function MealEditor({ date, meal, scanner, startBarcode, onSave }: {
  date: string; meal?: Meal; scanner: boolean; startBarcode: boolean; onSave: (date: string) => void
}) {
  const { t, language } = useLanguage()
  const { state: catalog, retry } = useCatalog()
  const [kind, setKind] = useState<MealKind>(meal?.kind ?? 'lunch')
  const [when, setWhen] = useState(meal?.date ?? date)
  const [barcode, setBarcode] = useState(startBarcode)
  const searchInput = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const search = useDeferredValue(query)
  const [items, setItems] = useState<DraftItem[]>(() => meal?.items.map(item => ({
    ...item, id: crypto.randomUUID(), grams: String(item.grams),
  })) ?? [])
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [scan, setScan] = useState<{ backend: string; missing: string[]; photo: Blob }>()
  const [keepPhoto, setKeepPhoto] = useState(Boolean(meal?.photo))
  const photo = scan?.photo ?? meal?.photo
  const draftId = useRef(meal?.id ?? crypto.randomUUID())
  const selectedItems = items.map(({ food, grams }) => ({ food, grams: Number(grams) }))
  const valid = selectedItems.length > 0 && selectedItems.every(item => validGrams(item.grams) && item.grams >= 0.01)
  const results = useMemo(() => catalog.status === 'ready' ? searchFoods(catalog.entries, search, search ? 8 : 4) : [], [catalog, search])
  const canAdd = items.length < 100
  const dirty = kind !== (meal?.kind ?? 'lunch') || when !== (meal?.date ?? date)
    || keepPhoto !== Boolean(meal?.photo) || items.length !== (meal?.items.length ?? 0)
    || items.some((item, i) => item.food.id !== meal?.items[i]?.food.id || Number(item.grams) !== meal?.items[i]?.grams)
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const newPortion = useRef<string | null>(null)
  useLayoutEffect(() => {
    if (!newPortion.current) return
    const input = document.getElementById('portion-' + newPortion.current)
    newPortion.current = null
    input?.focus({ preventScroll: true })
    input?.scrollIntoView({ block: 'center' })
  }, [items])

  function addFood(food: Food) {
    if (!canAdd) return
    const item = { id: crypto.randomUUID(), food, grams: '' }
    newPortion.current = item.id
    setBarcode(false)
    setItems(current => [...current, item])
  }

  function receiveScan(result?: Extract<ScanEvent, { status: 'result' }>, blob?: Blob) {
    const next: DraftItem[] = []
    setKeepPhoto(false)
    if (result && blob && catalog.status === 'ready') {
      const missing: string[] = []
      for (const label of result.labels) {
        const options = matchSuggestion(catalog.entries, label)
        const food = options[0]
        if (!food) missing.push(label)
        else if (!next.some(item => item.food.id === food.id)) {
          next.push({ id: crypto.randomUUID(), label, options, food, grams: '' })
        }
      }
      setScan({ backend: result.backend, missing, photo: blob })
    } else setScan(undefined)
    setItems(current => {
      const manual = current.filter(item => !item.label)
      return [...manual, ...next.filter(item => !manual.some(value => value.food.id === item.food.id))].slice(0, 100)
    })
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!valid || busy) return
    setBusy(true)
    setFailed(false)
    try {
      // WebKit can reject Blob writes in private IndexedDB sessions.
      const jpeg = keepPhoto && photo instanceof Blob ? await photo.arrayBuffer() : meal?.photo
      await saveMeal({ id: draftId.current, kind, date: when, items: selectedItems, photo: keepPhoto ? jpeg : undefined })
      onSave(when)
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  const mealFields = (
      <div className="form-row">
        <label>{t('mealType')}<select name="mealType" value={kind} onChange={event => setKind(event.target.value as MealKind)}>
          {mealKinds.map(value => <option key={value} value={value}>{t(value)}</option>)}
        </select></label>
        <label>{t('date')}<input name="mealDate" type="date" required value={when} min="1900-01-01" max="9999-12-30" onChange={event => setWhen(event.target.value)} /></label>
      </div>
  )

  const catalogPanel = (
    <section className="panel panel-pad catalog-panel" aria-labelledby="search-title">
      {!scan && mealFields}
      <button type="button" className="barcode-action" disabled={!canAdd} onClick={() => setBarcode(true)}>
        <Barcode size={23}/>{t('barcode')}
      </button>
      <h2 id="search-title">{t('search')}</h2>
      <label className="search-field"><Search size={18} /><input ref={searchInput} name="food" type="search" onKeyDown={event => { if (event.key === 'Enter') event.preventDefault() }} aria-label={t('search')} placeholder={t('searchHint')} value={query} onChange={event => setQuery(event.target.value)} /></label>
      {catalog.status === 'loading' && <p role="status">{t('loading')}</p>}
      {catalog.status === 'error' && <p role="alert" className="error">{t('catalogError')} <button type="button" className="link-button" onClick={retry}>{t('retry')}</button></p>}
      {catalog.status === 'ready' && <>
        {!search && !scanner && <QuickFoods foods={catalog.entries} onAdd={addFood} disabled={!canAdd}/>}
        {!search && scanner && <p className="list-label">{t('popular')}</p>}
        {!results.length && <p role="status">{t('noFoods')}</p>}
        {(search || scanner) && <ul className="food-search-results">
          {results.map(food => <li key={food.id}>
            <button type="button" className="food-option" disabled={!canAdd} onClick={() => addFood(food)}>
              <span><strong>{foodName(food, language)}</strong><small>{t(food.state)} · {food.per100.kcal} kcal / 100 g</small></span>
              <Plus size={19} aria-label={t('add')}/>
            </button>
          </li>)}
        </ul>}
      </>}
    </section>
  )

  return <>
    {barcode && <BarcodeDialog onAdd={addFood} onClose={() => setBarcode(false)}/>}
    <form autoComplete="off" data-dirty={dirty} className="editor-layout" onSubmit={event => { void submit(event) }}>
    {scanner && <Scanner ready={catalog.status === 'ready'} onResult={receiveScan}/>}
    {!scan && catalogPanel}
    <section className={'panel panel-pad ingredients-panel' + (scan ? ' scan-results' : '')} data-backend={scan?.backend}>
      <h2>{t(scan ? 'results' : 'ingredients')}</h2>
      {scan && <>
        <p role="status">{t(items.length ? 'review' : 'noResults')}</p>
        {scan.missing.map(label => <p key={label}><strong lang="en">{label}</strong> · {t('optionMissing')}</p>)}
      </>}
      {!items.length && <p className="muted">{t('emptyIngredients')}</p>}
      <ul className="ingredients">
        {items.map(item => {
          const name = foodName(item.food, language)
          const invalid = Boolean(item.grams) && (Number(item.grams) < 0.01 || !validGrams(Number(item.grams)))
          return <li key={item.id}>
            <div className="ingredient-name">
              {item.options ? <>
                <strong lang="en">{item.label}</strong>
                <div className="preparations">
                  {item.options.map(food => <button key={food.id} type="button" className="button secondary"
                    aria-pressed={food.id === item.food.id}
                    onClick={() => setItems(current => current.map(value => value.id === item.id ? { ...value, food } : value))}>
                    {foodName(food, language)} · {t(food.state)}
                  </button>)}
                </div>
              </> : <strong>{name}</strong>}
              <a href={foodSource(item.food)} target="_blank" rel="noreferrer">{item.food.barcode ? 'Open Food Facts' : t('source')} <ExternalLink size={12}/></a>
              {validGrams(Number(item.grams)) && <MacroValues values={sumNutrition([{ food: item.food, grams: Number(item.grams) }])} />}
            </div>
            <label>{t('grams')}<input id={'portion-' + item.id} name={'grams-' + item.id} aria-invalid={invalid}
              aria-describedby={invalid ? item.id : undefined} type="number" inputMode="decimal" aria-label={name + ' · ' + t('grams')} value={item.grams}
              min="0.01" max={maxGrams} step="any" placeholder="g" required
              onChange={event => {
                const grams = event.target.value
                setItems(current => current.map(value => value.id === item.id ? { ...value, grams } : value))
              }}/>
              {invalid && <span className="error" id={item.id}>{t('invalidWeight')}</span>}
            </label>
            <button type="button" className="icon-button minimal delete" aria-label={t('remove') + ' ' + name}
              onClick={() => setItems(current => current.filter(value => value.id !== item.id))}><Trash2 size={16}/></button>
          </li>
        })}
      </ul>
      {items.length > 0 && !valid && <p className="muted">{t('gramHelp')}</p>}
      {items.length > 0 && <button type="button" className="link-button" disabled={!canAdd} onClick={() => {
        setQuery('')
        searchInput.current?.focus()
        searchInput.current?.scrollIntoView({ block: 'center' })
      }}><Plus size={16}/>{t('moreFood')}</button>}
      {scan && mealFields}
      <div className="editor-total">
        <h3>{t('totals')}</h3>
        <MacroValues values={sumNutrition(selectedItems)} />
        <p>{t(items.some(item => item.food.barcode) ? 'checkLabel' : 'estimate')}</p>
      </div>
      {failed && <p className="error" role="alert">{t('genericError')}</p>}
      {photo && <label className="save-photo">
        <input name="savePhoto" type="checkbox" checked={keepPhoto} onChange={event => setKeepPhoto(event.target.checked)}/>
        <span>{t('savePhoto')}<small>{t('photoLocal')}</small></span>
      </label>}
      <button type="submit" className="button primary full" disabled={!valid || !when || busy}>{t(busy ? 'saving' : 'save')}</button>
    </section>
    {scan && catalogPanel}
    </form>
  </>
}
