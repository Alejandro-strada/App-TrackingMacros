import type { Food } from '../types/nutrition'

export function normalize(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

type Entry = { food: Food; phrases: string[]; tokens: Set<string> }
export function indexFoods(foods: Food[]): Entry[] {
  return foods.map(food => {
    const phrases = [food.es ?? '', food.en, ...food.aliases].map(normalize).filter(Boolean)
    return { food, phrases, tokens: new Set(phrases.flatMap(value => value.split(' '))) }
  })
}

let catalog: Promise<Entry[]> | undefined
export function loadCatalog() {
  catalog ??= fetch(import.meta.env.BASE_URL + 'data/usda-sr-legacy.json')
    .then(async response => {
      if (!response.ok) throw new Error('Catalog unavailable')
      const { foods } = await response.json() as { foods: Food[] }
      return indexFoods(foods)
    })
    .catch((error: unknown) => {
      catalog = undefined
      throw error
    })
  return catalog
}

export function searchFoods(entries: Entry[], query: string, limit = 10) {
  const search = normalize(query)
  if (!search) return entries.filter(entry => entry.food.es).slice(0, limit).map(entry => entry.food)
  const words = search.split(' ')
  return entries.flatMap(({ food, phrases, tokens }) => {
    if (!words.every(word => tokens.has(word) || [...tokens].some(token => token.startsWith(word)))) return []
    const level = phrases.includes(search) ? 4 : phrases.some(phrase => phrase.startsWith(search)) ? 3
      : phrases.some(phrase => phrase.includes(search)) ? 2 : 1
    return [{ food, score: level * 10 + Number(Boolean(food.es)) }]
  }).sort((a, b) => b.score - a.score).slice(0, limit).map(entry => entry.food)
}

export function matchSuggestion(entries: Entry[], label: string) {
  const key = normalize(label)
  if (!key) return []
  // Require a whole normalized phrase so incidental captions cannot turn into food records.
  return entries.filter(entry => entry.phrases.includes(key)).slice(0, 4).map(entry => entry.food)
}
