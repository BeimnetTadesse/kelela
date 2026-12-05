import { createContext, useContext, useState, type ReactNode } from 'react'
import type { SearchFilters } from '../api/services'

// Filters live in memory only (not the URL, not storage): a search the user typed must not end
// up in browser history or persistent storage (FR-03). Reloading the tab clears them.
export const EMPTY_FILTERS: SearchFilters = { category: '', region: '', language: '', q: '' }
type Ctx = { filters: SearchFilters; setFilters: (f: SearchFilters) => void }
const FiltersContext = createContext<Ctx | null>(null)

export function ServiceFiltersProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS)
  return <FiltersContext.Provider value={{ filters, setFilters }}>{children}</FiltersContext.Provider>
}

export function useServiceFilters() {
  const ctx = useContext(FiltersContext)
  if (!ctx) throw new Error('useServiceFilters must be used inside ServiceFiltersProvider')
  return ctx
}
