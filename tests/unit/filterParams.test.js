import { describe, expect, it } from 'vitest'
import {
  activeFilterCount,
  EMPTY_FILTERS,
  hasActiveFilters,
  readFilters,
  resultCountLabel,
  toApiFilters,
  toSearchParams,
} from '../../src/pages/search/filterParams'

describe('F-D8 search filters ↔ URL query string', () => {
  it('reads every filter from the URL', () => {
    const params = new URLSearchParams(
      'q=google&major=Computer+Science&combined=1&major2=Mathematics&company=HubSpot&role=SRE&status=open_to_chat',
    )
    expect(readFilters(params)).toEqual({
      q: 'google',
      major: 'Computer Science',
      combined: true,
      major2: 'Mathematics',
      company: ['HubSpot'],
      role: ['SRE'],
      status: 'open_to_chat',
    })
  })

  it('reads repeated company and role params as lists', () => {
    const params = new URLSearchParams('company=Google&company=Meta&role=SRE')
    expect(readFilters(params)).toMatchObject({ company: ['Google', 'Meta'], role: ['SRE'] })
    expect(toSearchParams(readFilters(params)).toString()).toBe(
      'company=Google&company=Meta&role=SRE',
    )
  })

  it('reads an empty URL as no filters', () => {
    expect(readFilters(new URLSearchParams())).toEqual(EMPTY_FILTERS)
  })

  it('round-trips through the URL', () => {
    const filters = { ...EMPTY_FILTERS, q: 'data science', major: 'Data Science' }
    expect(readFilters(toSearchParams(filters))).toEqual(filters)
  })

  it('leaves empty filters out of the URL', () => {
    expect(toSearchParams({ ...EMPTY_FILTERS, company: ['Google'] }).toString()).toBe(
      'company=Google',
    )
  })

  it('drops the second major from the URL when combined major is off', () => {
    const params = toSearchParams({ ...EMPTY_FILTERS, major: 'Physics', major2: 'Mathematics' })
    expect(params.has('major2')).toBe(false)
  })

  it('keeps spaces while typing (does not trim the value shown in the input)', () => {
    expect(readFilters(new URLSearchParams('q=data+')).q).toBe('data ')
  })
})

describe('F-D1–F-D5 search filters → API arguments', () => {
  it('trims values and leaves out empty ones', () => {
    expect(toApiFilters({ ...EMPTY_FILTERS, q: '  datadog ', role: ['   '] })).toEqual({
      query: 'datadog',
      major: undefined,
      secondMajor: undefined,
      company: undefined,
      role: undefined,
      networkingStatus: undefined,
    })
  })

  it('F-D3: only sends the second major when combined major is on', () => {
    const base = { ...EMPTY_FILTERS, major: 'Computer Science', major2: 'Mathematics' }
    expect(toApiFilters(base).secondMajor).toBeUndefined()
    expect(toApiFilters({ ...base, combined: true }).secondMajor).toBe('Mathematics')
  })

  it('knows whether any filter is active', () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false)
    expect(hasActiveFilters({ ...EMPTY_FILTERS, q: '   ' })).toBe(false)
    expect(hasActiveFilters({ ...EMPTY_FILTERS, status: 'open_to_chat' })).toBe(true)
  })

  it('counts active filters for the mobile Filters button', () => {
    expect(activeFilterCount(EMPTY_FILTERS)).toBe(0)
    expect(activeFilterCount({ ...EMPTY_FILTERS, q: 'x', major: 'Physics', combined: true })).toBe(
      2,
    )
  })

  it('F-D5: labels the result count', () => {
    expect(resultCountLabel(0)).toBe('0 alumni found')
    expect(resultCountLabel(1)).toBe('1 alum found')
    expect(resultCountLabel(3)).toBe('3 alumni found')
  })
})
