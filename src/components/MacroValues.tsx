import { useLanguage } from '../hooks/language'
import { nutrientKeys, type Macros } from '../types/nutrition'

export function MacroValues({ values, compact = false }: { values: Macros; compact?: boolean }) {
  const { t, locale } = useLanguage()
  return <dl className={'macro-values' + (compact ? ' compact' : '')}>
    {nutrientKeys.map(key => <div key={key} className={'nutrient ' + key}>
      <dt><span aria-hidden="true" />{t(key)}</dt>
      <dd>{new Intl.NumberFormat(locale, { maximumFractionDigits: key === 'kcal' ? 0 : 1 }).format(values[key])}
        <small> {key === 'kcal' ? 'kcal' : 'g'}</small>
      </dd>
    </div>)}
  </dl>
}
