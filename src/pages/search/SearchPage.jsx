import { useState } from 'react'
import { searchAlumni } from '../../api'
import { Button, PageHeader } from '../../components'
import { useSession } from '../../context/SessionContext'
import { useApi } from '../../hooks/useApi'
import { paths } from '../../routes'
import SearchFilters from './SearchFilters'
import SearchResults from './SearchResults'
import { activeFilterCount, hasActiveFilters, toApiFilters } from './filterParams'
import { useSearchFilters } from './useSearchFilters'
import './SearchPage.css'

/**
 * /search: find alumni by keyword, major (incl. combined majors), company,
 * role, and networking status. Students only (see the route guard in App.jsx).
 *
 * Requirements: F-D1 – F-D9. Filters live in the URL (useSearchFilters), so
 * the page can be linked to (/search?q=google) and Back restores it.
 */
export default function SearchPage() {
  const { user } = useSession()
  const { filters, setFilter, clearFilters } = useSearchFilters()

  // Refetch only when the actual query changes (not on a trailing space).
  const apiFilters = toApiFilters(filters)
  const queryKey = JSON.stringify(apiFilters)
  const {
    data: alumni,
    loading,
    error,
    reload,
  } = useApi(() => searchAlumni(apiFilters), [queryKey], { live: true })

  // On phones the filter panel is collapsed behind a "Filters" button so the
  // results are visible without scrolling past every field (IR1). On wider
  // screens the button is hidden and the panel always shows (see SearchPage.css).
  const [filtersOpen, setFiltersOpen] = useState(false)
  const activeCount = activeFilterCount(filters)

  // Search starts from the Search box on Home (Diagram 2: Home → Search →
  // Search Results), so this page links back there instead of having its own
  // spot in the side nav.
  return (
    <>
      <Button variant="ghost" size="sm" className="search-back" to={paths.home}>
        ← Home
      </Button>
      <PageHeader
        title="Search alumni"
        subtitle="Narrow down by major, company, or role, then reach out."
      />
      <div className="search-layout">
        <Button
          variant="secondary"
          className="search-filters-toggle"
          aria-expanded={filtersOpen}
          aria-controls="search-filters"
          aria-label={`${filtersOpen ? 'Hide filters' : 'Filters'}${
            activeCount ? `, ${activeCount} selected` : ''
          }`}
          onClick={() => setFiltersOpen((open) => !open)}
        >
          {filtersOpen ? 'Hide filters' : 'Filters'}
          {activeCount > 0 && (
            <span className="search-filters-toggle__count" aria-hidden="true">
              {activeCount}
            </span>
          )}
        </Button>
        <SearchFilters
          id="search-filters"
          open={filtersOpen}
          filters={filters}
          onChange={setFilter}
          onClear={clearFilters}
          canClear={hasActiveFilters(filters) || filters.combined}
        />
        <SearchResults
          alumni={alumni}
          loading={loading}
          error={error}
          onRetry={reload}
          onClear={clearFilters}
          viewerId={user.id}
        />
      </div>
    </>
  )
}
