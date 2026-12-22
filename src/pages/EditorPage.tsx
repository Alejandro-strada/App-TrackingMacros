import { ArrowLeft } from 'lucide-react'
import { useLanguage } from '../hooks/language'
import type { Meal } from '../types/nutrition'
import { MealEditor } from '../features/nutrition/MealEditor'

export default function EditorPage({ mode, startBarcode, date, meal, onSave, onBack }: {
  mode: 'scanner' | 'manual'; startBarcode: boolean; date: string; meal?: Meal; onSave: (date: string) => void; onBack: () => void
}) {
  const { t } = useLanguage()
  return <div className="page">
    <header className="page-heading">
      <div>
        {mode === 'manual' && <button type="button" className="link-button back" onClick={onBack}><ArrowLeft size={17}/>{t('back')}</button>}
        <h1>{t(mode === 'scanner' ? 'scanTitle' : meal ? 'editMeal' : 'newMeal')}</h1>
        {mode === 'scanner' && <p>{t('scanDescription')}</p>}
      </div>
    </header>
    <MealEditor startBarcode={startBarcode} date={date} meal={meal} scanner={mode === 'scanner'} onSave={onSave}/>
  </div>
}
