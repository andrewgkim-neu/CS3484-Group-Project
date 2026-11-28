import { Button, Checkbox, Dropdown, TextField } from '../../components'
import { MAJORS, NETWORKING_STATUSES } from '../../constants'

/**
 * The filter panel on the search page. Fully controlled: it shows `filters`
 * and reports every change through `onChange(key, value)`.
 *
 * Results update as you type (F-D5), so there is no Search button; pressing
 * Enter just keeps focus where it is.
 */
export default function SearchFilters({ id, open, filters, onChange, onClear, canClear }) {
  const text = (key) => (e) => onChange(key, e.target.value)

  return (
    <form
      id={id}
      className={`search-filters ${open ? 'search-filters--open' : ''}`.trim()}
      role="search"
      aria-label="Filter alumni"
      onSubmit={(e) => e.preventDefault()}
    >
      <TextField
        label="Keyword"
        type="search"
        hint="Name, job title, company, or skill"
        value={filters.q}
        onChange={text('q')}
        autoComplete="off"
      />

      <Dropdown
        label="Major"
        options={MAJORS}
        placeholder="Any major"
        value={filters.major}
        onChange={(value) => onChange('major', value)}
      />

      <Checkbox
        className="search-filters__checkbox"
        label="Combined major (two majors)"
        checked={filters.combined}
        onChange={(e) => onChange('combined', e.target.checked)}
      />
      {filters.combined && (
        <Dropdown
          label="Second major"
          hint={filters.major ? undefined : 'Pick a first major too'}
          options={MAJORS.filter((m) => m !== filters.major)}
          placeholder="Any second major"
          value={filters.major2}
          onChange={(value) => onChange('major2', value)}
        />
      )}

      <TextField
        label="Company"
        hint="Current or past"
        value={filters.company}
        onChange={text('company')}
        autoComplete="off"
      />
      <TextField
        label="Job role"
        hint="Current or past, e.g. Product"
        value={filters.role}
        onChange={text('role')}
        autoComplete="off"
      />

      <Dropdown
        label="Networking status"
        options={NETWORKING_STATUSES}
        placeholder="Any status"
        value={filters.status}
        onChange={(value) => onChange('status', value)}
      />

      <Button variant="secondary" onClick={onClear} disabled={!canClear}>
        Clear filters
      </Button>
    </form>
  )
}
