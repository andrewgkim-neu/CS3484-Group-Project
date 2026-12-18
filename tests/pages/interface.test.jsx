// Interface and cross-page requirements: F-D10, DR8, IR8, IR12, IR15.

import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { updateUser } from '../../src/api'
import { chooseOption } from '../helpers/dropdown'
import { renderApp } from '../helpers/renderApp'

const resultNames = () =>
  within(screen.getByRole('region', { name: /found/ }))
    .queryAllByRole('heading', { level: 3 })
    .map((h) => h.textContent)

describe('F-D10 Alumni search students', () => {
  it('F-D10: an alum can search students by major, class year, and skill', async () => {
    const user = userEvent.setup()
    renderApp('/search', { as: 'a1' })
    expect(await screen.findByRole('heading', { name: '4 students found' })).toBeInTheDocument()

    await chooseOption(user, 'Class of', '2027')
    await screen.findByRole('heading', { name: '2 students found' })
    expect(resultNames().sort()).toEqual(['Alex Chen', 'Sam Okafor'])

    await chooseOption(user, 'Major', 'Computer Science')
    await screen.findByRole('heading', { name: '1 student found' })
    expect(resultNames()).toEqual(['Alex Chen'])

    await user.click(screen.getAllByRole('button', { name: 'Clear filters' })[0])
    await user.type(screen.getByRole('textbox', { name: 'Skill' }), 'pytorch')
    await screen.findByRole('heading', { name: '1 student found' })
    expect(resultNames()).toEqual(['Priya Patel'])
  })

  it('F-D10: alumni Home links to the student search', async () => {
    renderApp('/home', { as: 'a1' })
    expect(await screen.findByRole('link', { name: 'Find students' })).toHaveAttribute(
      'href',
      '/search',
    )
  })
})

describe('DR8 Every page shows the latest profile data', () => {
  it('DR8: a saved title change shows on search results, Home, and the profile', async () => {
    await updateUser('a1', { currentTitle: 'Staff Software Engineer' })

    const search = renderApp('/search?q=Maria', { as: 's1' })
    expect(await screen.findByText(/Staff Software Engineer/)).toBeInTheDocument()
    search.unmount()

    const home = renderApp('/home', { as: 's1' })
    expect(await screen.findByText(/Staff Software Engineer @ Google/)).toBeInTheDocument()
    home.unmount()

    renderApp('/profile/a1', { as: 's1' })
    expect(await screen.findByText('Staff Software Engineer')).toBeInTheDocument()
  })
})

describe('IR8 Contact buttons say what will happen', () => {
  it('IR8: Send Message and Schedule Coffee Chat each have a one-line description', async () => {
    const view = renderApp('/profile/a1', { as: 's1' })
    expect(await screen.findByRole('link', { name: 'Send Message' })).toHaveAccessibleDescription(
      'Ask a question or request a referral',
    )
    view.unmount()

    renderApp('/profile/s1', { as: 'a1' })
    expect(await screen.findByRole('link', { name: 'Send Message' })).toHaveAccessibleDescription(
      'Start a conversation',
    )
    expect(screen.getByRole('link', { name: 'Schedule Coffee Chat' })).toHaveAccessibleDescription(
      'Invite them to a coffee chat at a date and time you pick',
    )
  })

  it('IR8: the chat thread tools are described too', async () => {
    renderApp('/chat/a1', { as: 's1' })
    expect(
      await screen.findByRole('button', { name: 'Ask for a referral' }),
    ).toHaveAccessibleDescription('Sends Maria a request card to accept or decline')
  })
})

describe('IR12 One h1 per page, and the tab names the page', () => {
  const pages = [
    ['/', null, 'Welcome · AlumNU'],
    ['/login', null, 'Log in to AlumNU · AlumNU'],
    ['/signup', null, 'Create an account · AlumNU'],
    ['/home', 's1', 'Home · AlumNU'],
    ['/search', 's1', 'Search alumni · AlumNU'],
    ['/search', 'a1', 'Search students · AlumNU'],
    ['/profile/a1', 's1', 'Maria Gonzalez · AlumNU'],
    ['/me', 's1', 'My Profile · AlumNU'],
    ['/posts/p1', 's1', 'Open to giving referrals at Google · AlumNU'],
    ['/posts/new', 'a1', 'New post · AlumNU'],
    ['/chat/a1', 's1', 'Messages · AlumNU'],
    ['/calendar', 's1', 'My Calendar · AlumNU'],
    ['/schedule/s1', 'a1', 'Coffee chat with Alex Chen · AlumNU'],
    ['/settings', 's1', 'Settings · AlumNU'],
    ['/nowhere', 's1', 'Page not found · AlumNU'],
  ]

  it.each(pages)('IR12: %s (as %s) has one h1 and the tab title "%s"', async (path, as, title) => {
    const view = renderApp(path, as ? { as } : {})
    await waitFor(() => expect(document.title).toBe(title))
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    view.unmount()
  })
})

describe('IR15 Images and icon-only buttons have text alternatives', () => {
  const pages = [
    ['/home', 's1'],
    ['/home', 'a1'],
    ['/search', 's1'],
    ['/profile/a1', 's1'],
    ['/me', 's1'],
    ['/chat/a1', 's1'],
    ['/calendar', 's1'],
    ['/settings', 's1'],
  ]

  it.each(pages)(
    'IR15: on %s (as %s) every button and link has a name, and every image has alt text',
    async (path, as) => {
      const view = renderApp(path, { as })
      await waitFor(() => expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1))
      // Wait for the page's data to finish loading.
      await waitFor(() => expect(screen.queryByRole('status', { name: /loading/i })).toBeNull())

      for (const control of [...screen.getAllByRole('button'), ...screen.getAllByRole('link')]) {
        expect(control).toHaveAccessibleName()
      }
      // <img> needs an alt attribute: the person's name, or "" when it is decorative.
      for (const img of document.querySelectorAll('img')) expect(img).toHaveAttribute('alt')
      // Initials avatars sit beside the name, so screen readers skip them.
      for (const avatar of document.querySelectorAll('span.avatar')) {
        expect(avatar).toHaveAttribute('aria-hidden', 'true')
      }
      view.unmount()
    },
  )
})
