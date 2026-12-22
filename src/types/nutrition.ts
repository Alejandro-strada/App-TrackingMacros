export const nutrientKeys = ['kcal', 'protein', 'carbs', 'fat'] as const
export type Nutrient = typeof nutrientKeys[number]
export type Macros = Record<Nutrient, number>
export type Food = {
  id: number
  barcode?: string
  en: string
  es: string | null
  aliases: string[]
  state: 'raw' | 'cooked' | 'ready' | 'unspecified'
  per100: Macros
}
export const mealKinds = ['breakfast', 'lunch', 'dinner', 'snack'] as const
export type MealKind = typeof mealKinds[number]
export type Ingredient = { food: Food; grams: number }
export type Meal = {
  id: string
  date: string
  kind: MealKind
  items: Ingredient[]
  photo?: ArrayBuffer
  updatedAt: number
}
