import { Coffee, Cookie, Moon, Pencil, Sun, Trash2, Utensils } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { db } from '../database/diary'
import { foodName, sumNutrition } from '../features/nutrition/nutrition'
import { useLanguage } from '../hooks/language'
import type { Meal } from '../types/nutrition'
import { fromDateKey } from '../utils/dates'

function MealPhoto({ photo }: { photo: ArrayBuffer }) {
  const image = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const src = URL.createObjectURL(new Blob([photo], { type: 'image/jpeg' }))
    if (image.current) image.current.src = src
    return () => URL.revokeObjectURL(src)
  }, [photo])
  return <img className="meal-icon" ref={image} alt=""/>
}

const icons = { breakfast: Coffee, lunch: Sun, dinner: Moon, snack: Cookie }
export function MealList({ meals, onEdit, showDate = false }: {
  meals: Meal[]; onEdit: (meal: Meal) => void; showDate?: boolean
}) {
  const { t, locale, language } = useLanguage()
  const [failed, setFailed] = useState(false)
  if (!meals.length) return <div className="empty-state">
    <span className="empty-icon"><Utensils size={20}/></span>
    <strong>{t('emptyTitle')}</strong>
    <p>{t('empty')}</p>
  </div>
  return <>
    {failed && <p role="alert" className="error">{t('genericError')}</p>}
    <ul className="meals">
      {meals.map(meal => {
        const Icon = icons[meal.kind]
        return <li key={meal.id}>
          {meal.photo ? <MealPhoto photo={meal.photo}/> : <span className="meal-icon"><Icon size={19} /></span>}
          <div className="meal-detail">
            <strong>{t(meal.kind)}{showDate && <small>{new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(fromDateKey(meal.date))}</small>}</strong>
            <p>{meal.items.map(item => foodName(item.food, language)).join(' · ')}</p>
          </div>
          <span className="meal-kcal">{Math.round(sumNutrition(meal.items).kcal)} <small>kcal</small></span>
          <button type="button" className="icon-button minimal" aria-label={t('edit')} onClick={() => onEdit(meal)}><Pencil size={17}/></button>
          <button type="button" className="icon-button minimal delete" aria-label={t('remove')} onClick={() => {
            if (window.confirm(t('removeMeal'))) void db.meals.delete(meal.id).catch(() => setFailed(true))
          }}><Trash2 size={17}/></button>
        </li>
      })}
    </ul>
  </>
}
