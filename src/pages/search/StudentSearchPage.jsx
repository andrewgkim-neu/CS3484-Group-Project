import { useSearchParams, useLocation } from 'react-router'
import { getStudents, searchStudents } from '../../api'
import {
  Breadcrumbs,
  Button,
  Card,
  Dropdown,
  EmptyState,
  ErrorMessage,
  HOME_CRUMB,
  PageHeader,
  ProfileCard,
  Spinner,
  TextField,
} from '../../components'
import { MAJORS } from '../../constants'
import { useApi } from '../../hooks/useApi'
import './SearchPage.css'

const KEYS = ['q', 'major', 'year', 'skill']

/**
 * /search for alumni (F-D10): find students by keyword, major, class year,
 * and skill, e.g. to recruit for a team. Students get the alumni search on
 * the same URL (SearchPage). Filters live in the URL like the alumni search,
 * so a profile's "Search results" crumb returns to the same results.
 */
export default function StudentSearchPage() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const filters = Object.fromEntries(KEYS.map((k) => [k, params.get(k) ?? '']))
  const apiFilters = {
    query: filters.q.trim() || undefined,
    major: filters.major || undefined,
    gradYear: filters.year || undefined,
    skill: filters.skill.trim() || undefined,
  }
  const key = JSON.stringify(apiFilters)
  const { data: students, loading, error, reload } = useApi(() => searchStudents(apiFilters), [key])
  // Class years that actually exist, newest first, for the dropdown.
  const { data: everyone } = useApi(() => getStudents(), [])
  const years = [...new Set((everyone ?? []).map((s) => s.gradYear).filter(Boolean))]
    .sort((a, b) => b - a)
    .map(String)

  const set = (name) => (value) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(name, value)
        else next.delete(name)
        return next
      },
      { replace: true },
    )
  const active = Object.values(apiFilters).some(Boolean)
  const clear = () => setParams(new URLSearchParams(), { replace: true })
  const fromResults = { from: { label: 'Search results', to: `/search${location.search}` } }
  const count = loading || error || !students ? null : students.length

  return (
    <>
      <Breadcrumbs items={[HOME_CRUMB, { label: 'Search students' }]} />
      <PageHeader
        title="Search students"
        subtitle="Find Northeastern students by major, class year, or skills."
      />
      <div className="student-search">
        <Card as="section" aria-label="Filters" className="student-search__filters">
          <TextField
            type="search"
            label="Keyword"
            placeholder="Name, skill, or target company"
            value={filters.q}
            onChange={(e) => set('q')(e.target.value)}
          />
          <Dropdown
            label="Major"
            options={MAJORS}
            placeholder="Any major"
            value={filters.major}
            onChange={set('major')}
          />
          <Dropdown
            label="Class of"
            options={years}
            placeholder="Any year"
            value={filters.year}
            onChange={set('year')}
          />
          <TextField
            label="Skill"
            placeholder="e.g. Python"
            value={filters.skill}
            onChange={(e) => set('skill')(e.target.value)}
          />
          {active && (
            <Button variant="ghost" size="sm" onClick={clear}>
              Clear filters
            </Button>
          )}
        </Card>

        <section className="search-results" aria-labelledby="student-results-heading">
          <h2 id="student-results-heading" className="search-results__count" aria-live="polite">
            {count === null
              ? 'Searching…'
              : `${count} ${count === 1 ? 'student' : 'students'} found`}
          </h2>
          {loading && <Spinner label="Loading students…" />}
          {error && <ErrorMessage error={error} onRetry={reload} />}
          {count === 0 && (
            <EmptyState
              title="No students match"
              action={
                <Button variant="secondary" onClick={clear}>
                  Clear filters
                </Button>
              }
            >
              Try a different major or year, or fewer filters.
            </EmptyState>
          )}
          {count > 0 && (
            <ul className="grid search-results__list">
              {students.map((s) => (
                <li key={s.id}>
                  <ProfileCard user={s} linkState={fromResults} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
