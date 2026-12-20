import { useEffect, useState } from 'react'
import { loadCatalog } from '../services/catalog'

type CatalogState =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; entries: Awaited<ReturnType<typeof loadCatalog>> }

export function useCatalog() {
  const [state, setState] = useState<CatalogState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    void loadCatalog().then(entries => {
      if (active) setState({ status: 'ready', entries })
    }, () => {
      if (active) setState({ status: 'error' })
    })
    return () => { active = false }
  }, [attempt])
  return { state, retry: () => { setState({ status: 'loading' }); setAttempt(value => value + 1) } }
}
