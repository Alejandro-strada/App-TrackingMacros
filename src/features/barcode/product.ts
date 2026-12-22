import type { Food } from '../../types/nutrition'

export function validCode(code: string) {
  if (!/^(?:\d{8}|\d{12,14})$/.test(code) || /^0+$/.test(code)) return false
  return [...code].reverse().reduce((sum, digit, i) => sum + Number(digit) * (i % 2 ? 3 : 1), 0) % 10 === 0
}

export function productFood(code: string, product: Record<string, unknown>): Food | undefined {
  const text = (value: unknown) => typeof value === 'string' ? value.trim().slice(0, 360) : ''
  const name = text(product.product_name) || text(product.product_name_es)
  const data = product.nutriments as Record<string, unknown> | undefined
  if (!validCode(code) || !data || !name || product.nutrition_data_per === '100ml') return
  const kcal = data['energy-kcal_100g']
  const protein = data.proteins_100g
  const carbs = data.carbohydrates_100g
  const fat = data.fat_100g
  const valid = (value: unknown, max = 100): value is number =>
    typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max
  if (!valid(kcal, 1000) || !valid(protein) || !valid(carbs) || !valid(fat)) return
  // Keep commercial product IDs outside the local FDC range. Preserve leading zeros separately.
  return { id: 1e14 + Number(code), barcode: code, en: name, es: text(product.product_name_es) || null,
    state: 'ready', aliases: [], per100: { kcal, protein, carbs, fat } }
}

export async function lookup(code: string, signal: AbortSignal) {
  if (!validCode(code)) return
  const fields = 'code,product_name,product_name_es,brands,nutriments,nutrition_data_per'
  const response = await fetch('https://world.openfoodfacts.org/api/v2/product/' + code + '.json?fields=' + fields,
    { signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
  if (response.status === 404) return
  if (!response.ok) throw new Error('Lookup unavailable')
  const result = await response.json()
  if (result.status === 1 && result.product && Number(result.code) === Number(code)) return productFood(code, result.product)
}
