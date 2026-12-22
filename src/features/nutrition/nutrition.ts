import { nutrientKeys, type Food, type Ingredient, type Macros } from '../../types/nutrition'

export const datasetVersion = 'USDA SR Legacy 2018-04'
export const maxGrams = 10000

export function validGrams(grams: number) {
  return Number.isFinite(grams) && grams > 0 && grams <= maxGrams
}

export function sumNutrition(items: readonly Ingredient[]): Macros {
  const total: Macros = { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  for (const { food, grams } of items) {
    if (!validGrams(grams)) continue
    for (const key of nutrientKeys) total[key] += food.per100[key] * grams / 100
  }
  return total
}

export function foodName(food: Food, language: 'es' | 'en') {
  return language === 'es' ? food.es ?? food.en : food.en
}

export function foodSource(food: Food) {
  if (food.barcode) return 'https://world.openfoodfacts.org/product/' + food.barcode
  return 'https://fdc.nal.usda.gov/food-details/' + food.id + '/nutrients'
}
