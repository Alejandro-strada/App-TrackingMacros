import { createContext, useContext } from 'react'
import { translator, type Language } from '../services/strings'
export const LanguageContext = createContext<Language>('es')
export function useLanguage() {
  const language = useContext(LanguageContext)
  return { language, t: translator(language), locale: language === 'es' ? 'es-MX' : 'en-US' }
}
