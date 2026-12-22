import { ChartNoAxesCombined } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { useLanguage } from '../hooks/language'
import type { Meal } from '../types/nutrition'

const TrendChart = lazy(() => import('./TrendChart'))

export function MealTrend({ meals, first, last }: { meals?: Meal[]; first: string; last: string }) {
  const { t } = useLanguage()
  const loading = <p className="chart-placeholder" role="status">{t('loading')}</p>
  if (!meals) return loading
  if (!meals.length) return <div className="empty-state">
    <span className="empty-icon"><ChartNoAxesCombined size={20}/></span>
    <strong>{t('emptyChart')}</strong>
    <p>{t('trendHint')}</p>
  </div>
  return <Suspense fallback={loading}>
    <TrendChart meals={meals} first={first} last={last}/>
  </Suspense>
}
