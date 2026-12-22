import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Food, Meal } from '../src/types/nutrition'
import { datasetVersion, sumNutrition, validGrams } from '../src/features/nutrition/nutrition'
import { indexFoods, matchSuggestion, searchFoods } from '../src/services/catalog'
import { mealsToCsv, parseBackup } from '../src/services/backup'
import { dateRange, daysBetween } from '../src/utils/dates'
import { parseLabels } from '../src/ai/parse'

const data = JSON.parse(readFileSync('public/data/usda-sr-legacy.json', 'utf-8')) as { foods: Food[] }
const foods = indexFoods(data.foods)
const banana = data.foods.find(food => food.id === 173944)!
const meal: Meal = { id: 'example', date: '2026-12-19', kind: 'lunch', items: [{ food: banana, grams: 125 }], updatedAt: 1000 }

describe('USDA nutrition', () => {
  it('scales and sums official values by weight', () => {
    expect(banana.per100).toEqual({ kcal: 89, carbs: 22.84, protein: 1.09, fat: 0.33 })
    const total = sumNutrition([...meal.items, { food: banana, grams: 25 }])
    expect(total.kcal).toBeCloseTo(133.5)
    expect(total.protein).toBeCloseTo(1.635)
    expect(total.carbs).toBeCloseTo(34.26)
    expect(total.fat).toBeCloseTo(0.495)
  })
  it('validates weights and preserves zero values', () => {
    expect([NaN, Infinity, 0, -1, 10001].every(grams => !validGrams(grams))).toBe(true)
    expect(validGrams(0.25)).toBe(true)
    expect(data.foods.every(food => Object.values(food.per100).length === 4)).toBe(true)
  })
  it('finds common Mexican names and synonyms', () => {
    expect(searchFoods(foods, 'platano')[0].id).toBe(173944)
    expect(searchFoods(foods, 'tortilla maíz')[0].id).toBe(175036)
    expect(searchFoods(foods, 'frijol negro')[0].id).toBe(173735)
    expect(searchFoods(foods, 'xpyxq')).toEqual([])
  })
})

describe('scanner output and backup', () => {
  it('accepts short unique suggestions and filters prose artifacts', () => {
    expect(parseLabels('The visible foods in this photo are:\n- Banana\n- Covered in white background.\n- banana')).toEqual(['Banana'])
    expect(parseLabels('The visible foods in this photo are a banana.')).toEqual(['banana'])
    expect(parseLabels('Rice, beans and Chicken.')).toEqual(['Rice', 'beans', 'Chicken'])
    expect(parseLabels('none')).toEqual([])
    expect(matchSuggestion(foods, 'Banana')[0].id).toBe(173944)
    expect(matchSuggestion(foods, 'Covered in white background')).toEqual([])
  })
  it('exports spreadsheet-safe CSV and restores only valid records', () => {
    const payload = { schema: 1, dataset: datasetVersion, meals: [meal] }
    expect(parseBackup(JSON.stringify(payload))).toEqual([meal])
    expect(() => parseBackup(JSON.stringify({ ...payload, meals: [meal, meal] }))).toThrow()
    expect(() => parseBackup(JSON.stringify({ ...payload, meals: [{ ...meal, date: '2026-02-30' }] }))).toThrow()
    expect(mealsToCsv([meal])).toContain('"173944","Bananas, raw","Plátano","125","111.25"')
    const formula = { ...meal, items: [{ food: { ...banana, en: '=SUM(1)' }, grams: 10 }] }
    expect(mealsToCsv([formula])).toContain('"\'=SUM(1)"')
  })
})

it('returns Monday-based weeks and leap-month ranges', () => {
  expect(dateRange('2026-12-19', 'week')).toEqual(['2026-12-14', '2026-12-20'])
  expect(daysBetween(...dateRange('2028-02-10', 'month'))).toHaveLength(29)
})

it('keeps the final calendar month and week within four-digit years', () => {
  expect(daysBetween(...dateRange('9999-12-30', 'month'))).toHaveLength(31)
  expect(daysBetween(...dateRange('9999-12-30', 'week')).at(-1)).toBe('9999-12-31')
})

it('preserves barcode provenance and rejects incomplete product data', async () => {
  const { productFood, validCode } = await import('../src/features/barcode/product')
  expect(validCode('3017620422004')).toBe(false)
  expect(productFood('3017620422003', { product_name: 'Incomplete', nutriments: {} })).toBeUndefined()
  const food = productFood('3017620422003', { product_name: 'Spread',
    nutriments: { 'energy-kcal_100g': 539, proteins_100g: 6.3, carbohydrates_100g: 57.5, fat_100g: 30.9 } })!
  const meals = [{ ...meal, items: [{ food, grams: 20 }] }]
  expect(parseBackup(JSON.stringify({ schema: 1, dataset: datasetVersion, meals }))).toEqual(meals)
  expect(mealsToCsv(meals)).toContain('"Open Food Facts","3017620422003"')
})
