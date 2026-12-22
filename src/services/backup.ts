import { validCode } from '../features/barcode/product'
import { db } from '../database/diary'
import { datasetVersion, sumNutrition, validGrams } from '../features/nutrition/nutrition'
import { mealKinds, nutrientKeys, type Meal } from '../types/nutrition'
import { dateKey, fromDateKey } from '../utils/dates'

export function downloadFile(content: string, filename: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function mealsToCsv(meals: Meal[]) {
  const csvCell = (value: unknown) => {
    const text = String(value ?? '')
    const safe = typeof value === 'string' && /^[\s]*[=+@-]/.test(text) ? "'" + text : text
    return '"' + safe.replaceAll('"', '""') + '"'
  }
  const header = ['meal_id', 'date', 'meal', 'fdc_id', 'food_en', 'food_es', 'grams', ...nutrientKeys, 'dataset', 'barcode']
  const rows = meals.flatMap(meal => meal.items.map(item => {
    const macros = sumNutrition([item])
    return [meal.id, meal.date, meal.kind, item.food.barcode ? '' : item.food.id, item.food.en, item.food.es,
      item.grams, ...nutrientKeys.map(key => Number(macros[key].toFixed(4))), item.food.barcode ? 'Open Food Facts' : datasetVersion, item.food.barcode ?? '']
  }))
  return [header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n')
}

export async function exportDiary(format: 'csv' | 'json') {
  const meals = await db.meals.orderBy('date').toArray()
  const payload = format === 'csv' ? '\ufeff' + mealsToCsv(meals) :
    JSON.stringify({ schema: 1, dataset: datasetVersion, meals: meals.map(meal => ({ ...meal, photo: undefined })) }, null, 2)
  downloadFile(payload, 'macrolens-' + dateKey() + '.' + format, format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json')
}

function record(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}

function validMeal(meal: unknown): meal is Meal {
  if (!record(meal) || typeof meal.id !== 'string' || !/^[a-z0-9-]{1,64}$/i.test(meal.id)
    || typeof meal.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(meal.date)
    || dateKey(fromDateKey(meal.date)) !== meal.date || !mealKinds.some(kind => kind === meal.kind)
    || typeof meal.updatedAt !== 'number' || !Number.isSafeInteger(meal.updatedAt)
    || !Array.isArray(meal.items) || meal.items.length < 1 || meal.items.length > 100) return false
  return meal.items.every((item: unknown) => {
    if (!record(item) || typeof item.grams !== 'number' || !validGrams(item.grams)) return false
    const food = item.food
    if (!record(food) || typeof food.id !== 'number' || !Number.isSafeInteger(food.id) || food.id <= 0
      || typeof food.en !== 'string' || food.en.length < 1 || food.en.length > 400
      || !(food.es === null || typeof food.es === 'string' && food.es.length <= 400)
      || !Array.isArray(food.aliases) || food.aliases.length > 30
      || !food.aliases.every(alias => typeof alias === 'string' && alias.length <= 100)
      || !['raw', 'cooked', 'ready', 'unspecified'].some(state => state === food.state)) return false
    if (food.barcode !== undefined && (typeof food.barcode !== 'string' || !validCode(food.barcode)
      || food.id !== 1e14 + Number(food.barcode))) return false
    const values = food.per100
    return record(values) && nutrientKeys.every(key => typeof values[key] === 'number' &&
      Number.isFinite(values[key]) && values[key] >= 0 && values[key] <= (key === 'kcal' ? 1000 : 100))
  })
}

export function parseBackup(text: string) {
  const payload: unknown = JSON.parse(text)
  if (!record(payload) || payload.schema !== 1 || payload.dataset !== datasetVersion
    || !Array.isArray(payload.meals) || !payload.meals.every(validMeal)) throw new Error('Invalid backup')
  const ids = new Set(payload.meals.map(meal => meal.id))
  if (ids.size !== payload.meals.length) throw new Error('Duplicate meal ID')
  return payload.meals.map(({ id, date, kind, updatedAt, items }): Meal => ({
    id, date, kind, updatedAt,
    items: items.map(({ grams, food: { id: fdcId, barcode, en, es, state, per100, aliases } }) => ({
      grams, food: { id: fdcId, barcode, en, es, state, aliases, per100: {
        kcal: per100.kcal, protein: per100.protein, carbs: per100.carbs, fat: per100.fat,
      } },
    })),
  }))
}

export async function restoreDiary(file: File) {
  if (file.size > 20 * 1024 * 1024) throw new Error('Backup too large')
  const meals = parseBackup(await file.text())
  return db.transaction('rw', db.meals, async () => {
    const previous = await db.meals.bulkGet(meals.map(meal => meal.id))
    const merged = meals.filter((meal, index) => !previous[index] || previous[index].updatedAt < meal.updatedAt)
    const photos = new Map(previous.map(meal => [meal?.id, meal?.photo]))
    await db.meals.bulkPut(merged.map(meal => ({ ...meal, photo: photos.get(meal.id) })))
    return merged.length
  })
}
