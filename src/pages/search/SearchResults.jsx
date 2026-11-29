import { useLocation } from 'react-router'
import { getSuggestedAlumni } from '../../api'
import { Button, EmptyState, ErrorMessage, ProfileCard, Spinner } from '../../components'
import { useApi } from '../../hooks/useApi'
import { resultCountLabel } from './filterParams'

/**
 * Results area: live count, loading/error states, the result cards (F-D9),
 * and the No Results state with suggestions (F-D6).
 */
export default function SearchResults({ alumni, loading, error, onRetry, onClear, viewerId }) {
  // The count is always rendered (even while loading) so screen readers hear
  // each update in the same live region.
  const count = loading || error || !alumni ? null : alumni.length
  // Profiles opened from here get a "Search results" crumb that returns to
  // these exact filters (F-D8).
  const location = useLocation()
  const fromResults = { from: { label: 'Search results', to: `/search${location.search}` } }

  return (
    <section className="search-results" aria-labelledby="search-results-heading">
      <h2 id="search-results-heading" className="search-results__count" aria-live="polite">
        {count === null ? 'Searching…' : resultCountLabel(count)}
      </h2>

      {loading && <Spinner label="Loading alumni…" />}
      {error && <ErrorMessage error={error} onRetry={onRetry} />}

      {count === 0 && <NoResults onClear={onClear} viewerId={viewerId} />}

      {count > 0 && (
        <ul className="grid search-results__list">
          {alumni.map((alum) => (
            <li key={alum.id}>
              <ProfileCard user={alum} linkState={fromResults} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** F-D6: explain, offer Clear filters, and suggest up to 3 related alumni. */
function NoResults({ onClear, viewerId }) {
  const { data: suggestions } = useApi(() => getSuggestedAlumni(viewerId, 3), [viewerId])

  return (
    <div className="stack">
      <EmptyState
        title="No alumni match your filters"
        action={<Button onClick={onClear}>Clear filters</Button>}
      >
        Try fewer filters, or a broader keyword.
      </EmptyState>

      {suggestions?.length > 0 && (
        <section className="stack-sm" aria-labelledby="search-suggestions-heading">
          <h3 id="search-suggestions-heading">Alumni you might want to meet</h3>
          <ul className="grid search-results__list">
            {suggestions.map((alum) => (
              <li key={alum.id}>
                <ProfileCard user={alum} footer={alum.matchReasons.join(' · ')} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
