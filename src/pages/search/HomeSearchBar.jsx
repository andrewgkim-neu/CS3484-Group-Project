import { useId, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Dropdown, Icon, TagInput } from '../../components'
import { MAJORS, NETWORKING_STATUSES } from '../../constants'
import { paths } from '../../routes'
import { EMPTY_FILTERS, toSearchParams } from './filterParams'
import './SearchPage.css'

const NO_FILTERS = { major: '', company: [], role: [], status: '' }

/**
 * The search box at the top of the student Home page (Final Prototype;
 * Diagram 2: Home → Search → Search Results). A Filters button beside it opens
 * the main filters, so you can narrow the search before running it. Search
 * opens the results with everything filled in: /search?q=…&major=… (F-C5).
 *
 * Handoff (Lok Ye → Kevin): drop <HomeSearchBar /> wherever it belongs on the
 * real Home page. It needs no props.
 */
export default function HomeSearchBar() {
  const navigate = useNavigate()
  const panelId = useId()
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState(NO_FILTERS)
  const [showFilters, setShowFilters] = useState(false)
  const activeCount = Object.values(filters).reduce(
    (sum, v) => sum + (Array.isArray(v) ? v.length : v.trim() ? 1 : 0),
    0,
  )
  const setFilter = (key) => (value) => setFilters((f) => ({ ...f, [key]: value }))

  const handleSubmit = (e) => {
    e.preventDefault()
    const params = toSearchParams({ ...EMPTY_FILTERS, ...filters, q: query.trim() })
    const qs = params.toString()
    navigate(qs ? `${paths.search}?${qs}` : paths.search)
  }

  return (
    <form className="home-search" role="search" aria-label="Search alumni" onSubmit={handleSubmit}>
      <label htmlFor="home-search-input" className="home-search__label">
        Search alumni
      </label>
      <div className="home-search__row">
        <div className="home-search__field">
          <span className="home-search__icon">
            <Icon name="search" size={18} />
          </span>
          <input
            id="home-search-input"
            className="input home-search__input"
            type="search"
            placeholder="Name, company, role, or skill"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Button
          variant="secondary"
          className="home-search__filters-button"
          aria-expanded={showFilters}
          aria-controls={panelId}
          aria-label={activeCount ? `Filters, ${activeCount} selected` : 'Filters'}
          onClick={() => setShowFilters((open) => !open)}
        >
          <Icon name="filter" size={18} />
          Filters
          {activeCount > 0 && (
            <span className="search-filters-toggle__count" aria-hidden="true">
              {activeCount}
            </span>
          )}
        </Button>
        <Button type="submit">Search</Button>
      </div>

      {showFilters && (
        <div id={panelId} className="home-search__filters">
          <Dropdown
            label="Major"
            options={MAJORS}
            placeholder="Any major"
            value={filters.major}
            onChange={setFilter('major')}
          />
          <TagInput
            inline
            variant="company"
            label="Company"
            placeholder="Current or past"
            value={filters.company}
            onChange={setFilter('company')}
          />
          <TagInput
            inline
            label="Job role"
            placeholder="e.g. Product"
            value={filters.role}
            onChange={setFilter('role')}
            variant="company"
          />
          <Dropdown
            label="Networking status"
            options={NETWORKING_STATUSES}
            placeholder="Any status"
            value={filters.status}
            onChange={setFilter('status')}
          />
          {activeCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="home-search__clear"
              onClick={() => setFilters(NO_FILTERS)}
            >
              Clear filters
            </Button>
          )}
        </div>
      )}
    </form>
  )
}
