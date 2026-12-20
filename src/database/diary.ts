import Dexie, { type EntityTable } from 'dexie'
import type { Meal } from '../types/nutrition'

export const db = new Dexie('macrolens-diary') as Dexie & { meals: EntityTable<Meal, 'id'> }
db.version(1).stores({ meals: 'id,date' })

export const listMeals = (first: string, last: string) =>
  db.meals.where('date').between(first, last, true, true).reverse().sortBy('date').then(meals =>
    meals.sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt - a.updatedAt))

export const saveMeal = (meal: Omit<Meal, "updatedAt">) => db.meals.put({ ...meal, updatedAt: Date.now() })
