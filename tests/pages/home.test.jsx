// Home pages (/home): student and alumni views.
// Each describe/it name starts with its requirement ID from docs/REQUIREMENTS.md.

import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { dismissSuggestion, getPosts, getSuggestedAlumni, updateUser } from '../../src/api'
import { TEST_NOW } from '../setup'
import { currentPath, renderApp } from '../helpers/renderApp'

const expectPath = (path) => waitFor(() => expect(currentPath()).toBe(path))
const region = (name) => screen.findByRole('region', { name })
const cardNames = (section) =>
  within(section)
    .getAllByRole('article')
    .map((card) => within(card).getByRole('heading', { level: 3 }).textContent)

describe('F-C1–F-C5 Student home', () => {
  it('greets the student and shows today’s date in the corner', async () => {
    renderApp('/home', { as: 's1' })
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Welcome back, Alex' }),
    ).toBeInTheDocument()
    expect(document.querySelector('.home-header time')).toHaveAttribute('dateTime', TEST_NOW)
  })

  it('F-C5: the Search box is at the top, above the card rows', async () => {
    renderApp('/home', { as: 's1' })
    const search = await screen.findByRole('searchbox', { name: 'Search alumni' })
    const recommended = await region('Recommended Connections')
    expect(
      search.compareDocumentPosition(recommended) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('F-C1: shows suggested alumni (up to 6), each with the reason it was suggested', async () => {
    renderApp('/home', { as: 's1' })
    const section = await region('Recommended Connections')
    const expected = await getSuggestedAlumni('s1', 6)
    expect(expected.length).toBeLessThanOrEqual(6)
    const cards = within(section).getAllByRole('article')
    expect(cards).toHaveLength(Math.min(3, expected.length))
    for (const [i, card] of cards.entries()) {
      expect(card).toHaveTextContent(expected[i].matchReasons[0])
      expect(card).toHaveTextContent(`${expected[i].currentTitle} @ ${expected[i].currentCompany}`)
    }
  })

  it('F-C2: the › arrow shows the next set of recommendations, and ‹ goes back', async () => {
    const user = userEvent.setup()
    const expected = await getSuggestedAlumni('s1', 6)
    expect(expected.length).toBeGreaterThan(3) // seed data has enough to page
    renderApp('/home', { as: 's1' })
    const section = await region('Recommended Connections')
    const first = cardNames(section)

    const previous = within(section).getByRole('button', {
      name: 'Previous recommended connections',
    })
    expect(previous).toBeDisabled()
    await user.click(within(section).getByRole('button', { name: 'More recommended connections' }))

    expect(within(section).getByRole('status')).toHaveTextContent(`Showing 4–${expected.length} of`)
    expect(cardNames(section)).not.toEqual(first)
    await user.click(previous)
    expect(cardNames(section)).toEqual(first)
  })

  it('F-C1: there are enough suggestions to page through (6, in two sets of 3)', async () => {
    expect(await getSuggestedAlumni('s1', 6)).toHaveLength(6)
  })

  it('× (Not interested) removes a suggestion, moves focus to Undo, and Undo brings it back', async () => {
    const user = userEvent.setup()
    const [top] = await getSuggestedAlumni('s1', 6)
    const name = `${top.firstName} ${top.lastName}`
    renderApp('/home', { as: 's1' })
    const section = await region('Recommended Connections')

    await user.click(within(section).getByRole('button', { name: `Not interested in ${name}` }))
    await waitFor(() => expect(cardNames(section)).not.toContain(name))
    const undo = within(section).getByRole('button', { name: 'Undo' })
    expect(section).toHaveTextContent(`You won’t see ${name} in your suggestions.`)
    expect(undo).toHaveFocus()
    expect(within(section).getByText(/Showing 1–3 of 6/)).toBeInTheDocument() // next match filled in

    await user.click(undo)
    await waitFor(() => expect(cardNames(section)).toContain(name))
    expect(within(section).queryByRole('button', { name: 'Undo' })).toBeNull()
  })

  it('a dismissed suggestion stays hidden after leaving and coming back', async () => {
    const user = userEvent.setup()
    const [top] = await getSuggestedAlumni('s1', 6)
    const name = `${top.firstName} ${top.lastName}`
    const { unmount } = renderApp('/home', { as: 's1' })
    const section = await region('Recommended Connections')
    await user.click(within(section).getByRole('button', { name: `Not interested in ${name}` }))
    await waitFor(() => expect(cardNames(section)).not.toContain(name))
    unmount()

    renderApp('/home', { as: 's1' })
    const again = await region('Recommended Connections')
    expect(cardNames(again)).not.toContain(name)
  })

  it('See all alumni opens the full search results', async () => {
    const user = userEvent.setup()
    renderApp('/home', { as: 's1' })
    const section = await region('Recommended Connections')
    await user.click(within(section).getByRole('link', { name: 'See all alumni' }))
    await expectPath('/search')
  })

  it('F-C3: Open Referrals lists openings newest first, with company and apply-by date', async () => {
    renderApp('/home', { as: 's1' })
    const section = await region('Open Referrals')
    expect(cardNames(section)).toEqual([
      'Open to giving referrals at Google',
      'Spotify ML internship referrals',
      'Datadog is hiring new grads in Boston',
    ])
    const google = within(section).getAllByRole('article')[0]
    expect(google).toHaveTextContent('Google')
    expect(google).toHaveTextContent('Apply by Dec 15')
    // Advice posts aren't openings
    expect(within(section).queryByText('Breaking into product management')).toBeNull()
  })

  it('F-C4: clicking a recommended alum’s name opens their profile', async () => {
    const user = userEvent.setup()
    const [top] = await getSuggestedAlumni('s1', 6)
    renderApp('/home', { as: 's1' })
    const section = await region('Recommended Connections')
    await user.click(
      within(section).getByRole('link', { name: `${top.firstName} ${top.lastName}` }),
    )
    await expectPath(`/profile/${top.id}`)
  })

  it('recommended cards are clickable as a whole, with Message as a separate link', async () => {
    renderApp('/home', { as: 's1' })
    const section = await region('Recommended Connections')
    const card = within(section).getAllByRole('article')[0]
    expect(card).toHaveClass('home-card--clickable') // stretched link, see Home.css
    const links = within(card).getAllByRole('link')
    expect(links).toHaveLength(2)
    expect(links[1]).toHaveAccessibleName(/^Message /)
  })

  it('F-C2: Open Referrals also pages with its side arrows', async () => {
    const user = userEvent.setup()
    renderApp('/home', { as: 's1' })
    const section = await region('Open Referrals')
    const first = cardNames(section)
    await user.click(within(section).getByRole('button', { name: 'More open referrals' }))
    expect(cardNames(section)).not.toEqual(first)
    expect(within(section).getByRole('status')).toHaveTextContent('Showing 4–6 of 6')
  })

  it('IR11: when › reaches the last page it is disabled, and focus moves to ‹', async () => {
    const user = userEvent.setup()
    renderApp('/home', { as: 's1' })
    const section = await region('Open Referrals')
    const next = within(section).getByRole('button', { name: 'More open referrals' })
    await user.click(next)
    expect(next).toBeDisabled()
    expect(within(section).getByRole('button', { name: 'Previous open referrals' })).toHaveFocus()
  })

  it('referral cards open the post page from anywhere, with Message as a separate shortcut', async () => {
    renderApp('/home', { as: 's1' })
    const section = await region('Open Referrals')
    const card = within(section).getAllByRole('article')[0]
    expect(card).toHaveClass('home-card--post-link') // stretched title link, see Home.css
    const links = within(card).getAllByRole('link')
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['/posts/p1', '/chat/a1'])
  })

  it('F-C4: Message on a referral opens a chat with the alum who posted it', async () => {
    const user = userEvent.setup()
    renderApp('/home', { as: 's1' })
    const section = await region('Open Referrals')
    await user.click(within(section).getByRole('link', { name: 'Message Maria' }))
    await expectPath('/chat/a1')
  })

  it('F-C8: with no real matches, still suggests alumni open to helping, and nudges to fill in the profile', async () => {
    await updateUser('s1', { major: '', targetCompanies: [], targetRoles: [] })
    renderApp('/home', { as: 's1' })
    const section = await region('Recommended Connections')
    expect(await within(section).findByText(/open to helping students/)).toBeInTheDocument()
    expect(within(section).getByRole('link', { name: 'your profile' })).toHaveAttribute(
      'href',
      '/me',
    )
    // There are still cards to browse, with arrows to see more
    expect(within(section).getAllByRole('article')).toHaveLength(3)
    expect(
      within(section).getByRole('button', { name: 'More recommended connections' }),
    ).toBeEnabled()
  })

  it('F-C8: shows the empty message only when there is truly nobody to suggest', async () => {
    const all = await getSuggestedAlumni('s1', 100)
    for (const alum of all) await dismissSuggestion('s1', alum.id)
    renderApp('/home', { as: 's1' })
    const section = await region('Recommended Connections')
    expect(within(section).getByText(/No suggestions yet/)).toBeInTheDocument()
  })
})

describe('F-C6 Alumni home', () => {
  it('F-C6: lists pending referral requests with a Review link to the chat', async () => {
    const user = userEvent.setup()
    renderApp('/home', { as: 'a1' })
    const section = await region(/Referral requests/)
    const item = (await within(section).findByRole('link', { name: 'Alex Chen' })).closest('li')
    expect(within(item).getByText(/ at /)).toBeInTheDocument() // "<role> at <company>"
    await user.click(
      within(item).getByRole('link', { name: 'Review Alex Chen’s referral request' }),
    )
    await expectPath('/chat/s1')
  })

  it('F-C6: lists recent conversations, most recent first', async () => {
    renderApp('/home', { as: 'a1' })
    const section = await region('Recent messages')
    const names = (await within(section).findAllByRole('listitem')).map(
      (li) => li.querySelector('.home-list__name').textContent,
    )
    expect(names).toEqual(['Jordan Rivera', 'Alex Chen'])
  })

  it('lists upcoming coffee chats with the student and topic', async () => {
    renderApp('/home', { as: 'a5' }) // Rachel has a chat with Alex on Nov 21
    const section = await region(/Upcoming coffee chats/)
    expect(await within(section).findByRole('link', { name: 'Alex Chen' })).toBeInTheDocument()
    expect(within(section).getByText('New-grad roles at Datadog')).toBeInTheDocument()
  })

  it('shows empty states when there is nothing to do', async () => {
    renderApp('/home', { as: 'a6' })
    expect(await screen.findByText('No pending referral requests.')).toBeInTheDocument()
    expect(screen.getByText('No coffee chats scheduled.')).toBeInTheDocument()
  })

  it('has a New post button', async () => {
    const user = userEvent.setup()
    renderApp('/home', { as: 'a1' })
    // The one in the page header (the side nav has its own New post link)
    const main = await screen.findByRole('main')
    await user.click(await within(main).findByRole('link', { name: 'New post' }))
    await expectPath('/posts/new')
  })
})

describe('F-C7 Create post', () => {
  it('F-C7: an empty title or description shows field errors and nothing is posted', async () => {
    const user = userEvent.setup()
    renderApp('/posts/new', { as: 'a1' })
    await user.click(await screen.findByRole('button', { name: 'Publish post' }))
    expect(screen.getByText('Give your post a title')).toBeVisible()
    expect(screen.getByText('Describe the opportunity')).toBeVisible()
    expect(screen.getByLabelText(/^Title/)).toHaveFocus()
    expect(currentPath()).toBe('/posts/new')
  })

  it('F-C7: publishes the post, opens it, and it tops the Open Referrals feed', async () => {
    const user = userEvent.setup()
    renderApp('/posts/new', { as: 'a1' })
    await user.type(await screen.findByLabelText(/^Title/), 'Google is hiring SRE co-ops')
    await user.type(screen.getByLabelText(/^Description/), 'Reach out with your resume.')
    // The live preview updates as you type
    const preview = screen.getByRole('complementary', { name: 'Preview' })
    expect(preview).toHaveTextContent('Google is hiring SRE co-ops')
    await user.click(screen.getByRole('button', { name: 'Publish post' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Google is hiring SRE co-ops' }),
    ).toBeInTheDocument()
    const posts = await getPosts({ type: 'referral' })
    expect(posts[0].title).toBe('Google is hiring SRE co-ops')
  })

  it('Cancel with unsaved changes asks before discarding', async () => {
    const user = userEvent.setup()
    renderApp('/posts/new', { as: 'a1' })
    await user.type(await screen.findByLabelText(/^Title/), 'Draft')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByRole('dialog', { name: 'Discard this post?' })).toBeInTheDocument()
  })

  it('F-A12: students can’t open the New post page', async () => {
    renderApp('/posts/new', { as: 's1' })
    await expectPath('/home')
  })
})

describe('F-A11 Landing page', () => {
  it('F-A11: explains AlumNU and offers Create an account and Log in to logged-out visitors', async () => {
    renderApp('/')
    expect(
      await screen.findByRole('heading', { level: 1, name: /Northeastern network/ }),
    ).toBeInTheDocument()
    const main = screen.getByRole('main')
    expect(within(main).getByRole('link', { name: /Create an account/ })).toHaveAttribute(
      'href',
      '/signup',
    )
    expect(within(main).getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login')
  })

  it('F-A11: logged-in users who open / go to Home', async () => {
    renderApp('/', { as: 's1' })
    await expectPath('/home')
  })
})
