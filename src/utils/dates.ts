export function dateKey(date = new Date()) {
  const pad = (value: number) => String(value).padStart(2, '0')
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-')
}
export function fromDateKey(value: string) {
  return new Date(value + 'T12:00:00')
}
export function moveDay(key: string, days: number) {
  const date = fromDateKey(key)
  date.setDate(date.getDate() + days)
  return dateKey(date)
}
export function daysBetween(first: string, last: string) {
  const days = []
  for (let date = first; date <= last; date = moveDay(date, 1)) {
    days.push(date)
    if (date === last) break
  }
  return days
}
export function dateRange(selected: string, period: 'day' | 'week' | 'month') {
  const date = fromDateKey(selected)
  if (period === 'month') return [
    dateKey(new Date(date.getFullYear(), date.getMonth(), 1)),
    dateKey(new Date(date.getFullYear(), date.getMonth() + 1, 0)),
  ] as const
  if (period === 'week') {
    const first = moveDay(selected, -((date.getDay() + 6) % 7))
    return [first, first > '9999-12-25' ? '9999-12-31' : moveDay(first, 6)] as const
  }
  return [selected, selected] as const
}
