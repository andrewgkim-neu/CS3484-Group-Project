// Lok Ye: viewing someone else's profile (/profile/:userId).
// Requirements F-E1 – F-E5 and F-D8 in docs/REQUIREMENTS.md.

import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { updateUser } from '../../src/api'
import { currentPath, renderApp } from '../helpers/renderApp'
import { dropdown } from '../helpers/dropdown'

const expectPath = (path) => waitFor(() => expect(currentPath()).toBe(path))
const findName = (name) => screen.findByRole('heading', { level: 1, name: new RegExp(name) })

describe('F-E1–F-E2 Student viewing an alum', () => {
  it('F-E1: shows their details and one Send Message button with its description', async () => {
    renderApp('/profile/a1', { as: 's1' })
    expect(await findName('Maria Gonzalez')).toBeInTheDocument()

    const sidebar = screen.getByRole('complementary', { name: 'Profile summary' })
    expect(within(sidebar).getByText('Google')).toBeInTheDocument()
    expect(within(sidebar).getByText('Senior Software Engineer')).toBeInTheDocument()
    expect(within(sidebar).getByText('Cambridge, MA')).toBeInTheDocument()
    expect(screen.getByText('Open to referrals')).toBeInTheDocument()
    for (const section of [
      'About Me',
      'Work History',
      'Networking Preferences',
      'Northeastern Details',
      'Skills',
      'Links',
    ]) {
      expect(screen.getByRole('heading', { level: 2, name: section })).toBeInTheDocument()
    }
    expect(screen.getByText(/Wayfair/)).toBeInTheDocument() // past job
    expect(screen.getByText('Kubernetes')).toBeInTheDocument()

    const message = screen.getByRole('link', { name: 'Send Message' })
    expect(message).toHaveAccessibleDescription('Ask a question or request a referral')
  })

  it('F-E1 / F-G5: students never see a Schedule Coffee Chat button', async () => {
    renderApp('/profile/a1', { as: 's1' })
    await findName('Maria Gonzalez')
    expect(screen.queryByRole('link', { name: /schedule/i })).not.toBeInTheDocument()
  })

  it('F-E2: Send Message opens the chat with that alum', async () => {
    const user = userEvent.setup()
    renderApp('/profile/a1', { as: 's1' })
    await user.click(await screen.findByRole('link', { name: 'Send Message' }))
    await expectPath('/chat/a1')
  })

  it('does not show private details (who can see the profile, current role card) to others', async () => {
    renderApp('/profile/a1', { as: 's1' })
    await findName('Maria Gonzalez')
    expect(screen.getByText('I’m open to:')).toBeInTheDocument()
    expect(screen.queryByText(/Students can view your profile/)).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Current Role' })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Edit/ })).toBeNull()
  })
})

describe('F-E3 Alum viewing a student', () => {
  it('F-E3: shows education, work history, skills, and resume, plus both contact buttons', async () => {
    renderApp('/profile/s1', { as: 'a1' })
    expect(await findName('Alex Chen')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Career Goals' })).toBeInTheDocument()
    expect(screen.getByText('alex_chen_resume.pdf')).toBeInTheDocument()

    expect(screen.getByRole('link', { name: 'Send Message' })).toHaveAccessibleDescription(
      'Start a conversation',
    )
    expect(screen.getByRole('link', { name: 'Schedule Coffee Chat' })).toHaveAccessibleDescription(
      'Invite them to a coffee chat at a date and time you pick',
    )
  })

  it('F-E3: Schedule Coffee Chat opens /schedule/:studentId', async () => {
    const user = userEvent.setup()
    renderApp('/profile/s1', { as: 'a1' })
    await user.click(await screen.findByRole('link', { name: 'Schedule Coffee Chat' }))
    await expectPath('/schedule/s1')
  })

  it('an alum viewing another alum only gets Send Message', async () => {
    renderApp('/profile/a5', { as: 'a1' })
    await findName('Rachel Levine')
    expect(screen.getByRole('link', { name: 'Send Message' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /schedule/i })).not.toBeInTheDocument()
  })
})

describe('F-E4–F-E5 Hidden and missing profiles', () => {
  it('F-E4: a hidden alum profile shows a private message and no details', async () => {
    await updateUser('a1', { profileVisibleToStudents: false })
    renderApp('/profile/a1', { as: 's1' })
    expect(
      await screen.findByRole('heading', { name: 'This alum has made their profile private' }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Wayfair/)).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Send Message' })).not.toBeInTheDocument()
  })

  it('F-E4: hiding only applies to students; other alumni still see the profile', async () => {
    await updateUser('a1', { profileVisibleToStudents: false })
    renderApp('/profile/a1', { as: 'a5' })
    expect(await findName('Maria Gonzalez')).toBeInTheDocument()
  })

  it('F-E5: an unknown id shows "We couldn’t find that profile" with a link to Search', async () => {
    renderApp('/profile/nobody', { as: 's1' })
    expect(
      await screen.findByRole('heading', { name: 'We couldn’t find that profile' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Search alumni' })).toHaveAttribute('href', '/search')
  })

  it('F-E5: alumni (who can’t use Search) get a link home instead', async () => {
    renderApp('/profile/nobody', { as: 'a1' })
    await screen.findByRole('heading', { name: 'We couldn’t find that profile' })
    expect(screen.getByRole('link', { name: 'Go home' })).toHaveAttribute('href', '/home')
  })

  it('opening your own profile id goes to My Profile', async () => {
    renderApp('/profile/s1', { as: 's1' })
    await expectPath('/me')
  })

  it('My Profile can preview the public view (no contact buttons, no edit buttons)', async () => {
    const user = userEvent.setup()
    renderApp('/me', { as: 's1' })
    await user.click(await screen.findByRole('link', { name: 'See how others view your profile' }))
    await expectPath('/profile/s1')
    expect(await screen.findByText(/how other people see your profile/)).toBeVisible()
    expect(screen.queryByRole('link', { name: 'Send Message' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Edit/ })).not.toBeInTheDocument()
  })
})

describe('F-D8 Back to search results', () => {
  it('F-D8: the Search results crumb on a profile restores the same filters and results', async () => {
    const user = userEvent.setup()
    renderApp('/search?major=Data+Science', { as: 's1' })
    await screen.findByRole('heading', { name: '2 alumni found' })

    await user.click(screen.getByRole('link', { name: 'Aisha Mohammed' }))
    await findName('Aisha Mohammed')
    const trail = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(within(trail).getByText('Aisha Mohammed')).toHaveAttribute('aria-current', 'page')
    await user.click(within(trail).getByRole('link', { name: 'Search results' }))

    await screen.findByRole('heading', { name: '2 alumni found' })
    expect(currentPath()).toBe('/search')
    expect(dropdown('Major')).toHaveTextContent('Data Science')
  })

  it('a profile opened directly shows the trail Home › name', async () => {
    renderApp('/profile/a1', { as: 's1' })
    await findName('Maria Gonzalez')
    const trail = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(
      within(trail)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Home', 'Maria Gonzalez'])
    expect(within(trail).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/home')
  })

  it('a profile opened from a chat shows Home › Messages › name', async () => {
    const user = userEvent.setup()
    renderApp('/chat/a1', { as: 's1' })
    await user.click(await screen.findByRole('link', { name: 'Maria Gonzalez, view profile' }))
    await findName('Maria Gonzalez')
    const trail = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(within(trail).getByRole('link', { name: 'Messages' })).toHaveAttribute(
      'href',
      '/chat/a1',
    )
  })

  it('IR10: Search → result → Send Message takes 2 clicks from the search page', async () => {
    const user = userEvent.setup()
    renderApp('/search', { as: 's1' })
    const results = await screen.findByRole('region', { name: /alumni found/ })
    await user.click(within(results).getByRole('link', { name: 'Maria Gonzalez' }))
    await user.click(await screen.findByRole('link', { name: 'Send Message' }))
    await expectPath('/chat/a1')
  })
})
