import { MealTrend } from '../../components/MealTrend'
import { ArrowUpRight, Barcode, Camera, ChevronRight, Flame, Plus } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { DatePicker } from '../../components/DatePicker'
import { MacroValues } from '../../components/MacroValues'
import { MealList } from '../../components/MealList'
import { listMeals } from '../../database/diary'
import { useLanguage } from '../../hooks/language'
import type { Meal } from '../../types/nutrition'
import { fromDateKey, moveDay } from '../../utils/dates'
import { sumNutrition } from '../nutrition/nutrition'

export default function Dashboard({ date, onDate, onScan, onBarcode, onNew, onEdit }: {
  date: string; onDate: (date: string) => void; onScan: () => void; onBarcode: () => void; onNew: () => void; onEdit: (meal: Meal) => void
}) {
  const { t, locale } = useLanguage()
  const start = moveDay(date, -6)
  const week = useLiveQuery(() => listMeals(start, date), [start, date])
  const meals = week?.filter(meal => meal.date === date) ?? []
  const totals = sumNutrition(meals.flatMap(meal => meal.items))

  return <div className="page">
    <header className="page-heading">
      <div>
        <h1>{t('dashboard')}</h1>
        <p className="display-date">{new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(fromDateKey(date))}</p>
      </div>
      <div className="heading-actions">
        <DatePicker date={date} onDate={onDate} />
        <button type="button" className="button secondary" onClick={onNew}><Plus size={17}/>{t('manual')}</button>
      </div>
    </header>
    <div className="dashboard-top">
      <section className="panel nutrition-panel" aria-labelledby="daily-title">
        <h2 id="daily-title"><Flame size={20} />{t('daily')}</h2>
        <div className="daily-values">
          <span className="daily-caption">{t('kcalTotal')}</span>
          <strong>{new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(totals.kcal)}</strong><span className="daily-unit">kcal</span>
        </div>
        <MacroValues values={totals} compact />
      </section>
      <div className="scan-options">
        <section className="scan-card" aria-labelledby="scan-invite">
          <img fetchPriority="high" src={import.meta.env.BASE_URL + 'images/scan-bowl.webp'} alt="" width="1200" height="675" />
          <div className="scan-card-content">
            <span className="scan-card-icon"><Camera size={20}/></span>
            <h2 id="scan-invite">{t('scanPhoto')}</h2>
            <p>{t('scanInvite')}</p>
            <button type="button" className="button light-button" onClick={onScan}>{t('openScanner')} <ArrowUpRight size={17}/></button>
          </div>
        </section>
        <button type="button" className="barcode-action" onClick={onBarcode}>
          <Barcode size={26}/>{t('barcode')}<ChevronRight size={19}/>
        </button>
      </div>
    </div>
    <div className="dashboard-bottom">
      <section className="panel panel-pad trend-panel">
        <h2>{t('movement')}</h2>
        <MealTrend meals={week} first={start} last={date} />
      </section>
      <section className="panel panel-pad diary-panel">
        <div className="section-heading">
          <h2>{t('yourMeals')}</h2>
        </div>
        {week ? <MealList meals={meals} onEdit={onEdit} /> : <p role="status">{t('loading')}</p>}
        <button type="button" className="link-button" onClick={onNew}><Plus size={17}/>{t('manual')}</button>
      </section>
    </div>
  </div>
}
