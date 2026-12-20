import { useId, useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { sumNutrition } from '../features/nutrition/nutrition'
import { useLanguage } from '../hooks/language'
import { nutrientKeys, type Ingredient, type Meal, type Nutrient } from '../types/nutrition'
import { daysBetween, fromDateKey } from '../utils/dates'

export default function TrendChart({ meals, first, last }: { meals: Meal[]; first: string; last: string }) {
  const { t, locale } = useLanguage()
  const [metric, setMetric] = useState<Nutrient>('kcal')
  const gradient = useId().replaceAll(':', '')
  const days = useMemo(() => {
    const byDate = new Map<string, Ingredient[]>()
    for (const meal of meals) byDate.set(meal.date, [...(byDate.get(meal.date) ?? []), ...meal.items])
    return daysBetween(first, last).map(date => ({ date, ...sumNutrition(byDate.get(date) ?? []) }))
  }, [first, last, meals])
  const fmt = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' })
  const displayDate = (date: string) => fmt.format(fromDateKey(date))
  return <>
    <div className="segmented chart-toggle" aria-label={t('chart')}>
      {nutrientKeys.map(key => <button type="button" key={key} aria-pressed={metric === key} onClick={() => setMetric(key)}>{t(key)}</button>)}
    </div>
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={184} debounce={60}>
        <AreaChart data={days} margin={{ top: 12, right: 12, bottom: 3, left: 0 }} accessibilityLayer aria-label={t(metric)}>
          <defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.25}/><stop offset="100%" stopColor="var(--accent)" stopOpacity={0.02}/>
          </linearGradient></defs>
          <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 4"/>
          <XAxis dataKey="date" tickFormatter={displayDate} tick={{ fill: 'var(--muted)', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={22} />
          <YAxis width={42} tick={{ fill: 'var(--muted)', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} domain={[0, meals.length ? 'auto' : metric === 'kcal' ? 200 : 20]} />
          <Tooltip labelFormatter={label => displayDate(String(label))} formatter={value => [new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(Number(value)), t(metric)]}
            contentStyle={{ borderRadius: 10, background: 'var(--surface)', borderColor: 'var(--line)', color: 'var(--text)' }} labelStyle={{ color: 'var(--text)' }} />
          <Area type="monotone" dataKey={metric} stroke="var(--accent)" strokeWidth={2} fill={'url(#' + gradient + ')'} dot={days.length === 1} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
      {!meals.length && <p className="chart-empty">{t('emptyChart')}</p>}
    </div>
  </>
}
