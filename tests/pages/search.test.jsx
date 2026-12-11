// Lok Ye: alumni search page (/search). Requirements F-D1 – F-D9 in docs/REQUIREMENTS.md.

import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { getAlumni } from '../../src/api'
import { currentPath, renderApp } from '../helpers/renderApp'
import { chooseOption, dropdown } from '../helpers/dropdown'

/** Wait until the live result count says `text`, e.g. "2 alumni found". */
const expectCount = (text) => screen.findByRole('heading', { name: text })

/** Names on the result cards (not the "you might like" suggestions). */
function resultNames() {
  const list = screen.getByRole('heading', { name: /found$/ }).parentElement.querySelector('ul')
  return within(list)
    .getAllByRole('article')
    .map((card) => within(card).getByRole('heading', { level: 3 }).textContent)
    .sort()
}

async function openSearch(route = '/search') {
  const user = userEvent.setup()
  renderApp(route, { as: 's1' }) // student Alex Chen
  await expectCount(`${(await getAlumni()).length} alumni found`)
  return user
}

describe('F-D1–F-D5 Alumni search filters', () => {
  it('F-D1: a keyword matches name, title, company, major, bio, or skills', async () => {
    const user = await openSearch()
    await user.type(screen.getByLabelText('Keyword'), 'datadog')
    await expectCount('1 alum found')
    expect(resultNames()).toEqual(['Rachel Levine'])
  })

  it('F-D1: keyword search ignores upper/lower case and finds skills', async () => {
    const user = await openSearch()
    await user.type(screen.getByLabelText('Keyword'), 'KUBERNETES')
    await expectCount('1 alum found')
    expect(resultNames()).toEqual(['Maria Gonzalez'])
  })

  it('F-D2: the Major filter shows only alumni with that major', async () => {
    const user = await openSearch()
    await chooseOption(user, 'Major', 'Data Science')
    await expectCount('2 alumni found')
    for (const card of screen.getAllByRole('article')) {
      expect(within(card).getByText('Data Science')).toBeInTheDocument()
    }
  })

  it('F-D3: Combined major shows only alumni whose degree includes both majors', async () => {
    const user = await openSearch()
    await chooseOption(user, 'Major', 'Computer Science')
    await user.click(screen.getByLabelText('Combined major (two majors)'))
    await chooseOption(user, 'Second major', 'Business Administration')
    await expectCount('1 alum found')
    expect(resultNames()).toEqual(['Marcus Johnson'])
  })

  it('F-D4: Company matches past positions too', async () => {
    const user = await openSearch()
    await user.type(screen.getByLabelText('Company'), 'Wayfair{Enter}') // Maria's previous job
    await expectCount('1 alum found')
    expect(resultNames()).toEqual(['Maria Gonzalez'])
  })

  it('F-D4: Job role matches current or past titles', async () => {
    const user = await openSearch()
    await user.type(screen.getByLabelText('Job role'), 'product{Enter}')
    await expectCount('2 alumni found')
  })

  it('Company chips: Enter adds a chip, several chips match any of them, and × removes one', async () => {
    const user = await openSearch()
    await user.type(screen.getByLabelText('Company'), 'Wayfair{Enter}')
    await expectCount('1 alum found')
    expect(screen.getByRole('button', { name: 'Remove Wayfair' })).toBeInTheDocument()

    await user.type(screen.getByLabelText('Company'), 'Spotify{Enter}')
    await expectCount('2 alumni found') // Wayfair OR Spotify, not both

    await user.click(screen.getByRole('button', { name: 'Remove Wayfair' }))
    await expectCount('1 alum found')
  })

  it('F-D5: filters combine with AND, and the count matches the cards shown', async () => {
    const user = await openSearch()
    await chooseOption(user, 'Major', 'Computer Science')
    await user.type(screen.getByLabelText('Company'), 'HubSpot{Enter}')
    await expectCount('1 alum found')
    expect(resultNames()).toEqual(['Marcus Johnson'])
  })
})

describe('F-D6–F-D7 No results and clearing filters', () => {
  it('F-D6: no matches shows a message, Clear filters, and up to 3 suggestions', async () => {
    const user = await openSearch()
    await user.type(screen.getByLabelText('Keyword'), 'zzzz')
    await expectCount('0 alumni found')

    expect(screen.getByRole('heading', { name: 'No alumni match your filters' })).toBeVisible()
    // One Clear filters button in the panel, one in the empty state
    expect(screen.getAllByRole('button', { name: 'Clear filters' })).toHaveLength(2)

    const suggestions = await screen.findByRole('region', {
      name: 'Alumni you might want to meet',
    })
    const cards = within(suggestions).getAllByRole('article')
    expect(cards.length).toBeGreaterThan(0)
    expect(cards.length).toBeLessThanOrEqual(3)
  })

  it('F-D7: Clear filters resets every filter and shows all alumni', async () => {
    const user = await openSearch()
    const total = (await getAlumni()).length
    await user.type(screen.getByLabelText('Keyword'), 'engineer')
    await chooseOption(user, 'Major', 'Computer Science')
    await user.type(screen.getByLabelText('Company'), 'Google{Enter}')
    await expectCount('1 alum found')

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    await expectCount(`${total} alumni found`)
    expect(screen.getByLabelText('Keyword')).toHaveValue('')
    expect(dropdown('Major')).toHaveTextContent('Any major')
    expect(screen.queryByRole('button', { name: 'Remove Google' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeDisabled()
  })

  it('F-D6: the empty-state Clear filters button also resets the search', async () => {
    const user = await openSearch()
    await user.type(screen.getByLabelText('Keyword'), 'zzzz')
    await expectCount('0 alumni found')
    const emptyState = screen
      .getByRole('heading', { name: 'No alumni match your filters' })
      .closest('.empty-state')
    await user.click(within(emptyState).getByRole('button', { name: 'Clear filters' }))
    await expectCount(`${(await getAlumni()).length} alumni found`)
  })
})

describe('F-D8–F-D9 Results, links, and the URL', () => {
  it('IR1: the mobile Filters button toggles the panel and shows how many filters are on', async () => {
    const user = userEvent.setup()
    renderApp('/search?major=Computer+Science&company=Google', { as: 's1' })
    await expectCount('1 alum found')
    const toggle = screen.getByRole('button', { name: 'Filters, 2 selected' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveTextContent('2')
    expect(toggle).toHaveAttribute(
      'aria-controls',
      screen.getByRole('search', { name: 'Filter alumni' }).id,
    )
    await user.click(toggle)
    expect(screen.getByRole('button', { name: 'Hide filters, 2 selected' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
  })

  it('F-D9: each card shows name, title and company, major, year, and status', async () => {
    await openSearch()
    const card = screen.getByRole('link', { name: 'Maria Gonzalez' }).closest('article')
    expect(within(card).getByText('Senior Software Engineer at Google')).toBeInTheDocument()
    expect(within(card).getByText('Computer Science')).toBeInTheDocument()
    expect(within(card).getByText('’19')).toBeInTheDocument()
    expect(within(card).getByText('Open to referrals')).toBeInTheDocument()
  })

  it('the whole card opens the profile, but keyboards and screen readers see one link (the name)', async () => {
    await openSearch()
    const card = screen.getByRole('link', { name: 'Maria Gonzalez' }).closest('article')
    expect(card).toHaveClass('profile-card--clickable') // stretched link, see ProfileCard.css
    expect(within(card).getAllByRole('link')).toHaveLength(1)
  })

  it('F-D9 / IR10: clicking a name opens that profile', async () => {
    const user = await openSearch()
    await user.click(screen.getByRole('link', { name: 'Maria Gonzalez' }))
    await waitFor(() => expect(currentPath()).toBe('/profile/a1'))
  })

  it('F-C5 handoff: /search?q=… opens with the keyword filled in and results filtered', async () => {
    renderApp('/search?q=Google', { as: 's1' })
    await expectCount('1 alum found')
    expect(screen.getByLabelText('Keyword')).toHaveValue('Google')
  })

  it('F-D8: filters in the URL are applied when the page opens', async () => {
    renderApp('/search?major=Data+Science&company=Spotify', { as: 's1' })
    await expectCount('1 alum found')
    expect(dropdown('Major')).toHaveTextContent('Data Science')
    expect(screen.getByRole('button', { name: 'Remove Spotify' })).toBeInTheDocument()
  })
})

describe('F-C5 Search box on Home', () => {
  it('F-C5: typing in the Home search box and pressing Enter opens filtered results', async () => {
    const user = userEvent.setup()
    renderApp('/home', { as: 's1' })
    await user.type(
      await screen.findByRole('searchbox', { name: 'Search alumni' }),
      'Google{Enter}',
    )
    await waitFor(() => expect(currentPath()).toBe('/search'))
    await expectCount('1 alum found')
    expect(screen.getByLabelText('Keyword')).toHaveValue('Google')
  })

  it('the Filters button by the Home search box opens filters that carry into the results', async () => {
    const user = userEvent.setup()
    renderApp('/home', { as: 's1' })
    const filtersButton = await screen.findByRole('button', { name: 'Filters' })
    expect(filtersButton).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('combobox', { name: 'Major' })).toBeNull()

    await user.click(filtersButton)
    expect(filtersButton).toHaveAttribute('aria-expanded', 'true')
    await chooseOption(user, 'Major', 'Data Science')
    await user.type(screen.getByLabelText('Company'), 'Spotify{Enter}')
    expect(screen.getByRole('button', { name: 'Filters, 2 selected' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Search' }))
    await waitFor(() => expect(currentPath()).toBe('/search'))
    await expectCount('1 alum found')
    expect(dropdown('Major')).toHaveTextContent('Data Science')
    expect(screen.getByRole('button', { name: 'Remove Spotify' })).toBeInTheDocument()
  })

  it('an empty search opens every alum', async () => {
    const user = userEvent.setup()
    renderApp('/home', { as: 's1' })
    await user.click(await screen.findByRole('button', { name: 'Search' }))
    await expectCount(`${(await getAlumni()).length} alumni found`)
  })

  it('the results page shows the trail Home › Search alumni', async () => {
    renderApp('/search', { as: 's1' })
    const trail = await screen.findByRole('navigation', { name: 'Breadcrumb' })
    expect(within(trail).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/home')
    expect(within(trail).getByText('Search alumni')).toHaveAttribute('aria-current', 'page')
  })
})
