// Route guards and the role-aware nav bar, tested against the real app.

import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { signup } from '../../src/api'
import { currentPath, renderApp } from '../helpers/renderApp'

const expectPath = (path) => waitFor(() => expect(currentPath()).toBe(path))

describe('route guards', () => {
  it('F-A3: sends logged-out users to /login', async () => {
    renderApp('/home')
    await expectPath('/login')
  })

  it('sends logged-in users away from /login to /home', async () => {
    renderApp('/login', { as: 's1' })
    await expectPath('/home')
  })

  it('F-A7: sends unverified users to /verify', async () => {
    const user = await signup({
      email: 'fresh@northeastern.edu',
      password: 'password123!',
      role: 'student',
    })
    renderApp('/home', { as: user.id })
    await expectPath('/verify')
  })

  it('sends verified but not-onboarded users to their onboarding flow', async () => {
    const { verifyEmail } = await import('../../src/api')
    const user = await signup({
      email: 'fresh.alum@northeastern.edu',
      password: 'password123!',
      role: 'alumni',
    })
    await verifyEmail(user.id, '123456')
    renderApp('/home', { as: user.id })
    await expectPath('/onboarding/alumni')
  })

  it('F-D10: alumni opening Search get the student search instead', async () => {
    renderApp('/search', { as: 'a1' })
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Search students' }),
    ).toBeInTheDocument()
    expect(currentPath()).toBe('/search')
  })

  it('F-A12, F-G5, CR4: keeps students out of alumni-only pages', async () => {
    renderApp('/posts/new', { as: 's1' })
    await expectPath('/home')
  })

  it('F-G5: students cannot open the coffee-chat scheduling page', async () => {
    renderApp('/schedule/s2', { as: 's1' })
    await expectPath('/home')
  })

  it('F-E3: alumni can open the coffee-chat scheduling page for a student', async () => {
    renderApp('/schedule/s1', { as: 'a1' })
    await expectPath('/schedule/s1')
  })

  it('passes the :userId URL param through to the chat page', async () => {
    renderApp('/chat/a1', { as: 's1' })
    await expectPath('/chat/a1')
    // The thread for user a1 (Maria Gonzalez) opens.
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Maria Gonzalez, view profile' }),
    ).toBeInTheDocument()
  })

  it('F-A12: shows a "Page not found" page with a way home for unknown URLs', async () => {
    renderApp('/does-not-exist')
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go home' })).toHaveAttribute('href', '/')
  })
})

describe('nav bar', () => {
  const nav = () => screen.getByRole('navigation', { name: 'Main' })
  // Look the nav up fresh on each try: right after render the session is still
  // loading (logged-out top bar), then the side nav replaces it.
  const findInNav = (role, options) => waitFor(() => within(nav()).getByRole(role, options))

  it('shows Log in / Sign up when logged out', async () => {
    renderApp('/')
    expect(await findInNav('link', { name: 'Sign up' })).toBeInTheDocument()
  })

  it('IR9: students get Home, Messages, and Calendar (search starts from Home)', async () => {
    renderApp('/home', { as: 's1' })
    expect(await findInNav('link', { name: 'Home' })).toBeInTheDocument()
    expect(within(nav()).getByRole('link', { name: 'Messages' })).toBeInTheDocument()
    expect(within(nav()).getByRole('link', { name: 'Calendar' })).toBeInTheDocument()
    expect(within(nav()).queryByRole('link', { name: 'New post' })).not.toBeInTheDocument()
    expect(within(nav()).queryByRole('link', { name: /find alumni|search/i })).toBeNull()
  })

  it('IR9: shows alumni links for an alum', async () => {
    renderApp('/home', { as: 'a1' })
    expect(await findInNav('link', { name: 'New post' })).toBeInTheDocument()
    expect(within(nav()).queryByRole('link', { name: /find alumni|search/i })).toBeNull()
  })

  it('F-A9: Sign out in the Profile menu logs out and returns to the landing page', async () => {
    renderApp('/home', { as: 's1' })
    await userEvent.click(await findInNav('button', { name: /profile menu/ }))
    await userEvent.click(within(nav()).getByRole('button', { name: 'Sign out' }))
    await expectPath('/')
    expect(localStorage.getItem('hc:session')).toBeNull()
  })

  it('F-A9: after signing out, going back to a logged-in page sends you to /login', async () => {
    const view = renderApp('/home', { as: 's1' })
    await userEvent.click(await findInNav('button', { name: /profile menu/ }))
    await userEvent.click(within(nav()).getByRole('button', { name: 'Sign out' }))
    await expectPath('/')
    view.unmount()

    // Like pressing Back: the old page's URL opens again, but without a session.
    renderApp('/home')
    await expectPath('/login')
    expect(screen.queryByRole('heading', { name: /Recommended Connections/ })).toBeNull()
  })

  it('F-E7: the Profile menu has View/Edit Profile, which opens /me', async () => {
    const user = userEvent.setup()
    renderApp('/home', { as: 's1' })
    const profileButton = await findInNav('button', { name: /profile menu/ })
    expect(profileButton).toHaveAttribute('aria-expanded', 'false')
    await user.click(profileButton)
    expect(profileButton).toHaveAttribute('aria-expanded', 'true')
    await user.click(within(nav()).getByRole('link', { name: 'View/Edit Profile' }))
    await expectPath('/me')
    // The menu closes after navigating
    expect(within(nav()).queryByRole('link', { name: 'View/Edit Profile' })).toBeNull()
  })

  it('IR11: Esc closes the Profile menu and returns focus to its button', async () => {
    const user = userEvent.setup()
    renderApp('/home', { as: 's1' })
    const profileButton = await findInNav('button', { name: /profile menu/ })
    await user.click(profileButton)
    await user.keyboard('{Escape}')
    expect(within(nav()).queryByRole('button', { name: 'Sign out' })).toBeNull()
    expect(profileButton).toHaveFocus()
  })

  it('IR9: the side nav marks the current page', async () => {
    renderApp('/calendar', { as: 's1' })
    expect(await findInNav('link', { name: 'Calendar' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav()).getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')
  })

  it('IR9: Home stays marked on search results (search is part of Home)', async () => {
    renderApp('/search', { as: 's1' })
    expect(await findInNav('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
  })

  it('IR14: has a skip link to the main content', async () => {
    renderApp('/')
    expect(await screen.findByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
      'href',
      '#main',
    )
  })

  it('IR14: the skip link is the first thing Tab reaches, and its target can take focus', async () => {
    renderApp('/home', { as: 's1' })
    const skip = await screen.findByRole('link', { name: 'Skip to main content' })
    await userEvent.tab()
    expect(skip).toHaveFocus()
    const main = screen.getByRole('main')
    expect(main).toHaveAttribute('id', 'main')
    expect(main).toHaveAttribute('tabindex', '-1') // so following the link moves focus there
  })
})
