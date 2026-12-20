import { ArrowLeft } from 'lucide-react'
import { useRef, useState } from 'react'
import { useLanguage } from '../hooks/language'
import type { Food, Meal } from '../types/nutrition'
import { MealEditor } from '../features/nutrition/MealEditor'
import { Scanner } from '../features/scanner/Scanner'

export default function EditorPage({ mode, date, meal, onSave, onBack }: {
  mode: 'scanner' | 'manual'; date: string; meal?: Meal; onSave: (date: string) => void; onBack: () => void
}) {
  const { t } = useLanguage()
  const [suggestion, setSuggestion] = useState<{ food: Food; request: number }>()
  const requests = useRef(0)
  return <div className="page">
    <header className="page-heading">
      <div>
        {mode === 'manual' && <button type="button" className="link-button back" onClick={onBack}><ArrowLeft size={17}/>{t('back')}</button>}
        <h1>{t(mode === 'scanner' ? 'scanTitle' : meal ? 'editMeal' : 'newMeal')}</h1>
        {mode === 'scanner' && <p>{t('scanDescription')}</p>}
      </div>
    </header>
    {mode === 'scanner' && <Scanner onAdd={food => {
      setSuggestion({ food, request: ++requests.current })
    }}/>}
    <MealEditor date={date} meal={meal} suggestion={suggestion} onSave={onSave}/>
  </div>
}
