import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { EMPTY_FILTERS, readFilters, toSearchParams } from './filterParams'

/**
 * Search filters, stored in the URL query string (the single source of truth).
 *
 *   const { filters, setFilter, clearFilters } = useSearchFilters()
 *   setFilter('major', 'Data Science')
 *
 * Changes replace the current history entry instead of adding one per
 * keystroke, so Back still goes to the page before the search.
 */
export function useSearchFilters() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(() => readFilters(searchParams), [searchParams])

  const setFilter = useCallback(
    (key, value) => {
      setSearchParams(
        (current) => {
          const next = { ...readFilters(current), [key]: value }
          // Turning combined major off also drops the second major.
          if (key === 'combined' && !value) next.major2 = ''
          return toSearchParams(next)
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const clearFilters = useCallback(
    () => setSearchParams(toSearchParams(EMPTY_FILTERS), { replace: true }),
    [setSearchParams],
  )

  return { filters, setFilter, clearFilters }
}
