import { useState } from 'react'
import { searchAlumni } from '../../api'
import { Button, Icon, PageHeader, Breadcrumbs, HOME_CRUMB } from '../../components'
import { ROLES } from '../../constants'
import { useSession } from '../../context/SessionContext'
import { useApi } from '../../hooks/useApi'
import SearchFilters from './SearchFilters'
import SearchResults from './SearchResults'
import StudentSearchPage from './StudentSearchPage'
import { activeFilterCount, hasActiveFilters, toApiFilters } from './filterParams'
import { useSearchFilters } from './useSearchFilters'
import './SearchPage.css'

/**
 * /search: find alumni by keyword, major (incl. combined majors), company,
 * role, and networking status, for students. Alumni get StudentSearchPage on
 * the same URL (F-D10).
 *
 * Requirements: F-D1 – F-D9. Filters live in the URL (useSearchFilters), so
 * the page can be linked to (/search?q=google) and Back restores it.
 */
export default function SearchPage() {
  const { user } = useSession()
  return user.role === ROLES.ALUMNI ? <StudentSearchPage /> : <AlumniSearchPage user={user} />
}

/** Students searching alumni (F-D1 – F-D9). */
function AlumniSearchPage({ user }) {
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
      <Breadcrumbs items={[HOME_CRUMB, { label: 'Search alumni' }]} />
      <PageHeader
        title="Search alumni"
        subtitle="Narrow down by major, company, or role, then reach out."
      />
      <form
        className="search-bar"
        role="search"
        aria-label="Search by keyword"
        onSubmit={(e) => e.preventDefault()}
      >
        <span className="home-search__icon">
          <Icon name="search" size={18} />
        </span>
        <input
          className="input home-search__input"
          type="search"
          aria-label="Keyword"
          placeholder="Name, company, role, or skill"
          autoComplete="off"
          value={filters.q}
          onChange={(e) => setFilter('q', e.target.value)}
        />
      </form>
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
