import { MealTrend } from '../../components/MealTrend'
import { Download } from 'lucide-react'
import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { DatePicker } from '../../components/DatePicker'
import { MealList } from '../../components/MealList'
import { MacroValues } from '../../components/MacroValues'
import { db, listMeals } from '../../database/diary'
import { useLanguage } from '../../hooks/language'
import type { Meal } from '../../types/nutrition'
import { exportDiary } from '../../services/backup'
import { dateRange, daysBetween, fromDateKey, moveDay } from '../../utils/dates'
import { sumNutrition } from '../nutrition/nutrition'

const periods = ['day', 'week', 'month'] as const

export default function History({ date, onDate, onEdit }: { date: string; onDate: (date: string) => void; onEdit: (meal: Meal) => void }) {
  const { t, locale } = useLanguage()
  const [exportFailed, setExportFailed] = useState(false)
  const [period, setPeriod] = useState<typeof periods[number]>('week')
  const [first, last] = dateRange(date, period)
  const meals = useLiveQuery(() => listMeals(first, last), [first, last])
  const [monthStart, monthEnd] = dateRange(date, 'month')
  const loggedDays = useLiveQuery(() => db.meals.where('date')
    .between(monthStart, monthEnd, true, true).uniqueKeys(), [monthStart, monthEnd])
  const count = new Set(loggedDays)
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short' })
  function saveFile(format: 'csv' | 'json') {
    setExportFailed(false)
    void exportDiary(format).catch(() => setExportFailed(true))
  }
  return <div className="page">
    <header className="page-heading"><h1>{t('history')}</h1><DatePicker date={date} onDate={onDate}/></header>
    <div role="group" className="segmented period-toggle" aria-label={t('period')}>
      {periods.map(option => <button key={option} type="button" aria-pressed={option === period} onClick={() => setPeriod(option)}>{t(option)}</button>)}
    </div>
    <div className="history-overview">
      <section className="panel panel-pad calendar-panel">
        <h2>{new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(fromDateKey(date))}</h2>
        <div className="calendar-days">
          {Array.from({ length: 7 }, (_, index) => <span className="calendar-weekday" key={index} aria-hidden="true">
            {weekday.format(fromDateKey(moveDay('2026-01-05', index)))}
          </span>)}
          {daysBetween(monthStart, monthEnd).map((key, index) => <button key={key} type="button" className={count.has(key) ? 'has-meal' : undefined}
            style={index === 0 ? { gridColumnStart: ((fromDateKey(key).getDay() + 6) % 7) + 1 } : undefined}
            disabled={key > '9999-12-30'}
            onClick={() => { setPeriod('day'); onDate(key) }} aria-pressed={key === date}
            aria-label={new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(fromDateKey(key)) + (count.has(key) ? ', ' + t('loggedDay') : '')}>{Number(key.slice(-2))}</button>)}
        </div>
      </section>
      <section className="panel panel-pad trend-panel">
        <h2>{t('chart')}</h2>
        <MealTrend meals={meals} first={first} last={last} />
      </section>
    </div>
    <section className="panel panel-pad">
      <div className="section-heading">
        <h2>{t('yourMeals')}</h2>
        <div className="settings-actions">
          <button type="button" className="button secondary" onClick={() => saveFile('csv')}><Download size={16}/>{t('exportCsv')}</button>
          <button type="button" className="button secondary" onClick={() => saveFile('json')}><Download size={16}/>{t('exportJson')}</button>
        </div>
      </div>
      {exportFailed && <p role="alert" className="error">{t('genericError')}</p>}
      {meals ? <>
        <MacroValues values={sumNutrition(meals.flatMap(meal => meal.items))} />
        <MealList meals={meals} onEdit={onEdit} showDate={period !== 'day'}/>
      </> : <p role="status">{t('loading')}</p>}
    </section>
  </div>
}
