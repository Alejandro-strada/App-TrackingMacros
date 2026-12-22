import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useLanguage } from '../hooks/language'
import { dateKey, fromDateKey, moveDay } from '../utils/dates'

export function DatePicker({ date, onDate }: { date: string; onDate: (date: string) => void }) {
  const { t, locale } = useLanguage()
  const dateText = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(fromDateKey(date))
  return <div className="date-switch">
    <button type="button" className="icon-button minimal" disabled={date <= '1900-01-01'} aria-label={t('previous')} onClick={() => onDate(moveDay(date, -1))}><ChevronLeft size={17}/></button>
    <label className="date-control">
      <CalendarDays size={16} />
      <span>{date === dateKey() ? t('today') + ', ' : ''}{dateText}</span>
      <input name="day" autoComplete="off" type="date" aria-label={t('date')} value={date} min="1900-01-01" max="9999-12-30"
        onChange={event => { if (event.target.validity.valid && event.target.value) onDate(event.target.value) }}
        onClick={event => { try { event.currentTarget.showPicker?.() } catch { /* Native control remains available. */ } }} />
    </label>
    <button type="button" className="icon-button minimal" disabled={date >= '9999-12-30'} aria-label={t('next')} onClick={() => onDate(moveDay(date, 1))}><ChevronRight size={17}/></button>
  </div>
}
