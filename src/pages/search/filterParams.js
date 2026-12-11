// Pure helpers for the alumni search filters. No React here, so they're easy
// to unit test (tests/unit/filterParams.test.js).
//
// The filters live in the URL query string (e.g. /search?q=google&major=Data+Science)
// so that Back from a profile restores the same search (F-D8), and so the home
// page search bar can link straight to results (F-C5: /search?q=…).

/** Every filter, its URL parameter name, and its empty value. */
export const EMPTY_FILTERS = Object.freeze({
  q: '', // keyword (F-D1)
  major: '', // F-D2
  combined: false, // combined-major toggle (F-D3)
  major2: '', // second major, only used when `combined` is on (F-D3)
  company: [], // F-D4: chips; an alum matches ANY of them
  role: [], // F-D4: chips; an alum matches ANY of them
  status: '', // networking status
})

/**
 * Read filters from URLSearchParams. Unknown params are ignored.
 * Values are NOT trimmed here: the inputs show these values, and trimming
 * would eat the space while someone types "data science".
 */
export function readFilters(searchParams) {
  const get = (key) => searchParams.get(key) ?? ''
  return {
    q: get('q'),
    major: get('major'),
    combined: searchParams.get('combined') === '1',
    major2: get('major2'),
    // Repeated params (?company=Google&company=Meta); a single old link still works.
    company: searchParams.getAll('company').filter(Boolean),
    role: searchParams.getAll('role').filter(Boolean),
    status: get('status'),
  }
}

const LIST_KEYS = ['company', 'role']

/** Turn filters back into URLSearchParams, leaving out anything empty. */
export function toSearchParams(filters) {
  const params = new URLSearchParams()
  for (const key of ['q', 'major', 'status']) {
    if (filters[key]) params.set(key, filters[key])
  }
  for (const key of LIST_KEYS) {
    for (const item of filters[key] ?? []) params.append(key, item)
  }
  if (filters.combined) {
    params.set('combined', '1')
    if (filters.major2) params.set('major2', filters.major2)
  }
  return params
}

/** Map UI filters to the arguments searchAlumni() expects. */
export function toApiFilters(filters) {
  const clean = (value) => value?.trim() || undefined
  const list = (items) => {
    const cleaned = (items ?? []).map((i) => i.trim()).filter(Boolean)
    return cleaned.length ? cleaned : undefined
  }
  return {
    query: clean(filters.q),
    major: clean(filters.major),
    secondMajor: filters.combined ? clean(filters.major2) : undefined,
    company: list(filters.company),
    role: list(filters.role),
    networkingStatus: clean(filters.status),
  }
}

/** How many filters are changing the results (shown on the mobile "Filters" button). */
export function activeFilterCount(filters) {
  // Each chip counts on its own.
  return Object.values(toApiFilters(filters)).reduce(
    (sum, v) => sum + (Array.isArray(v) ? v.length : v ? 1 : 0),
    0,
  )
}

/** True when any filter would change the results. */
export function hasActiveFilters(filters) {
  return activeFilterCount(filters) > 0
}

/** "1 alum found" / "3 alumni found" */
export function resultCountLabel(count) {
  return `${count} ${count === 1 ? 'alum' : 'alumni'} found`
}
