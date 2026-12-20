import { useDeferredValue, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { ExternalLink, Plus, Search, Trash2 } from 'lucide-react'
import { saveMeal } from '../../database/diary'
import { MacroValues } from '../../components/MacroValues'
import { useCatalog } from '../../hooks/useCatalog'
import { useLanguage } from '../../hooks/language'
import { searchFoods } from '../../services/catalog'
import { mealKinds, type Food, type Meal, type MealKind } from '../../types/nutrition'
import { foodName, foodSource, maxGrams, sumNutrition, validGrams } from './nutrition'

type DraftItem = { id: string; food: Food; grams: string }
export function MealEditor({ date, meal, suggestion, onSave }: {
  date: string; meal?: Meal; suggestion?: { food: Food; request: number }; onSave: (date: string) => void
}) {
  const { t, language } = useLanguage()
  const { state: catalog, retry } = useCatalog()
  const [kind, setKind] = useState<MealKind>(meal?.kind ?? 'lunch')
  const [when, setWhen] = useState(meal?.date ?? date)
  const [query, setQuery] = useState('')
  const search = useDeferredValue(query)
  const [items, setItems] = useState<DraftItem[]>(() => meal?.items.map(item => ({
    ...item, id: crypto.randomUUID(), grams: String(item.grams),
  })) ?? [])
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const handled = useRef<number | undefined>(undefined)
  const draftId = useRef(meal?.id ?? crypto.randomUUID())
  const selectedItems = items.map(({ food, grams }) => ({ food, grams: Number(grams) }))
  const valid = selectedItems.length > 0 && selectedItems.every(item => validGrams(item.grams) && item.grams >= 0.01)
  const results = useMemo(() => catalog.status === 'ready' ? searchFoods(catalog.entries, search, search ? 8 : 4) : [], [catalog, search])
  const canAdd = items.length < 100

  useEffect(() => {
    if (!suggestion || suggestion.request === handled.current) return
    handled.current = suggestion.request
    const entry = { id: crypto.randomUUID(), food: suggestion.food, grams: '' }
    // The event originates in the scanner and can arrive while this editor is already open.
    setItems(current => current.some(item => item.food.id === entry.food.id) || current.length >= 100 ? current : [...current, entry])
  }, [suggestion])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!valid || busy) return
    setBusy(true)
    setFailed(false)
    try {
      await saveMeal({ id: draftId.current, kind, date: when, items: selectedItems })
      onSave(when)
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return <form className="editor-layout" onSubmit={event => { void submit(event) }}>
    <section className="panel panel-pad catalog-panel" aria-labelledby="search-title">
      <div className="form-row">
        <label>{t('mealType')}<select value={kind} onChange={event => setKind(event.target.value as MealKind)}>
          {mealKinds.map(value => <option key={value} value={value}>{t(value)}</option>)}
        </select></label>
        <label>{t('date')}<input type="date" required value={when} min="1900-01-01" max="9999-12-30" onChange={event => setWhen(event.target.value)} /></label>
      </div>
      <h2 id="search-title">{t('search')}</h2>
      <label className="search-field"><Search size={18} /><input type="search" aria-label={t('search')} placeholder={t('searchHint')} value={query} onChange={event => setQuery(event.target.value)} /></label>
      {catalog.status === 'loading' && <p role="status">{t('loading')}</p>}
      {catalog.status === 'error' && <p role="alert" className="error">{t('catalogError')} <button type="button" className="link-button" onClick={retry}>{t('retry')}</button></p>}
      {catalog.status === 'ready' && <>
        {!search && <p className="list-label">{t('popular')}</p>}
        {!results.length && <p role="status">{t('noFoods')}</p>}
        <ul className="food-search-results">
          {results.map(food => <li key={food.id}>
            <button type="button" className="food-option" disabled={!canAdd} onClick={() => {
              const item = { id: crypto.randomUUID(), food, grams: '' }
              setItems(current => [...current, item])
            }}>
              <span><strong>{foodName(food, language)}</strong><small>{t(food.state)} · {food.per100.kcal} kcal / 100 g</small></span>
              <Plus size={19} aria-label={t('add')}/>
            </button>
          </li>)}
        </ul>
      </>}
    </section>
    <section className="panel panel-pad ingredients-panel">
      <h2>{t('ingredients')}</h2>
      {!items.length && <p className="muted">{t('emptyIngredients')}</p>}
      <ul className="ingredients">
        {items.map(item => {
          const name = foodName(item.food, language)
          return <li key={item.id}>
            <div className="ingredient-name">
              <strong>{name}</strong>
              <a href={foodSource(item.food)} target="_blank" rel="noreferrer">{t('source')} <ExternalLink size={12}/></a>
              {validGrams(Number(item.grams)) && <MacroValues values={sumNutrition([{ food: item.food, grams: Number(item.grams) }])} />}
            </div>
            <label>{t('grams')}<input type="number" inputMode="decimal" aria-label={name + ' · ' + t('grams')} value={item.grams}
              min="0.01" max={maxGrams} step="any" placeholder="g" required
              onChange={event => {
                const grams = event.target.value
                setItems(current => current.map(value => value.id === item.id ? { ...value, grams } : value))
              }}/></label>
            <button type="button" className="icon-button minimal delete" aria-label={t('remove') + ' ' + name}
              onClick={() => setItems(current => current.filter(value => value.id !== item.id))}><Trash2 size={16}/></button>
          </li>
        })}
      </ul>
      {items.length > 0 && !valid && <p className="muted">{t('gramHelp')}</p>}
      <div className="editor-total">
        <h3>{t('totals')}</h3>
        <MacroValues values={sumNutrition(selectedItems)} />
        <p>{t('estimate')}</p>
      </div>
      {failed && <p className="error" role="alert">{t('genericError')}</p>}
      <button type="submit" className="button primary full" disabled={!valid || !when || busy}>{t(busy ? 'saving' : 'save')}</button>
    </section>
  </form>
}
