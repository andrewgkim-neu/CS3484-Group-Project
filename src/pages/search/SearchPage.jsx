import { searchAlumni } from '../../api'
import { PageHeader } from '../../components'
import { useSession } from '../../context/SessionContext'
import { useApi } from '../../hooks/useApi'
import SearchFilters from './SearchFilters'
import SearchResults from './SearchResults'
import { hasActiveFilters, toApiFilters } from './filterParams'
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

  return (
    <>
      <PageHeader
        title="Find alumni"
        subtitle="Search Northeastern alumni by major, company, or role, then reach out."
      />
      <div className="search-layout">
        <SearchFilters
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
