import { Apple, Banana, Beef, Soup, Carrot, Drumstick, Egg, Fish, Milk, Sandwich, Utensils, Wheat, Leaf, type LucideIcon } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { db } from '../../database/diary'
import { useLanguage } from '../../hooks/language'
import type { Food } from '../../types/nutrition'
import { foodName } from './nutrition'

const picks = new Map<number, LucideIcon>([
  [173424, Egg], [171477, Drumstick], [168878, Soup], [173944, Banana],
  [171705, Leaf], [172688, Sandwich], [172217, Milk], [171688, Apple],
  [171793, Beef], [175168, Fish], [173904, Wheat], [170393, Carrot],
])

export function QuickFoods({ foods, disabled, onAdd }: {
  foods: { food: Food }[]; disabled: boolean; onAdd: (food: Food) => void
}) {
  const { language, t } = useLanguage()
  const [recent, setRecent] = useState(false)
  const common = useMemo(() => {
    const selected = new Map(foods.filter(({ food }) => picks.has(food.id)).map(({ food }) => [food.id, food]))
    return [...picks.keys()].flatMap(id => selected.get(id) ?? [])
  }, [foods])
  const previous = useLiveQuery(async () => {
    const meals = await db.meals.orderBy('date').reverse().limit(24).toArray()
    const unique = new Map<number, Food>()
    for (const meal of meals.sort((a, b) => b.updatedAt - a.updatedAt)) {
      for (const { food } of meal.items) if (!unique.has(food.id)) unique.set(food.id, food)
    }
    return [...unique.values()].slice(0, 12)
  }, []) ?? []
  return <>
    <div className="segmented quick-tabs" role="group" aria-label={t('popular')}>
      <button type="button" aria-pressed={!recent} onClick={() => setRecent(false)}>{t('quick')}</button>
      <button type="button" aria-pressed={recent} onClick={() => setRecent(true)}>{t('recent')}</button>
    </div>
    {recent && !previous.length && <p>{t('empty')}</p>}
    {(!recent || previous.length > 0) && <p className="quick-note">{t('perHundred')}</p>}
    <div className="quick-grid">
      {(recent ? previous : common).map(food => {
        const Icon = picks.get(food.id) ?? Utensils
        return <button key={food.id} type="button" disabled={disabled} onClick={() => onAdd(food)}>
          <Icon size={29} strokeWidth={1.8} aria-hidden="true"/>
          <strong>{foodName(food, language)}</strong>
          <small>{food.per100.kcal} kcal</small>
        </button>
      })}
    </div>
  </>
}
