// Messaging, referral requests, coffee chats, and calendar.
// Each describe/it name starts with its requirement ID from docs/REQUIREMENTS.md.

import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { getConversation, getMeetings } from '../../src/api'
import { chooseOption, dropdown } from '../helpers/dropdown'
import { currentPath, renderApp } from '../helpers/renderApp'

const expectPath = (path) => waitFor(() => expect(currentPath()).toBe(path))
const conversationLinks = async () => {
  const nav = await screen.findByRole('navigation', { name: 'Conversations' })
  await within(nav).findAllByRole('link')
  return within(nav).getAllByRole('link')
}
const log = () => screen.findByRole('log')

describe('F-F1–F-F7 Messages and chat thread', () => {
  it('F-F1: lists conversations most recent first, with name, preview, and time', async () => {
    renderApp('/chat', { as: 's1' })
    const links = await conversationLinks()
    expect(links.map((l) => l.querySelector('.convo-row__name').textContent)).toEqual([
      'Maria Gonzalez',
      'Rachel Levine',
    ])
    expect(links[0]).toHaveTextContent('You: Referral request for Software Engineering Intern')
    expect(links[0].querySelector('time')).toHaveAttribute('datetime', '2026-11-17T17:30:00.000Z')
  })

  it('F-F2: Search conversations filters the list by name', async () => {
    const user = userEvent.setup()
    renderApp('/chat', { as: 's1' })
    await conversationLinks()
    await user.type(screen.getByRole('searchbox', { name: 'Search conversations' }), 'maria')
    expect(await conversationLinks()).toHaveLength(1)
    await user.clear(screen.getByRole('searchbox', { name: 'Search conversations' }))
    await user.type(screen.getByRole('searchbox', { name: 'Search conversations' }), 'zzz')
    expect(await screen.findByText(/No conversations match/)).toBeInTheDocument()
  })

  it('F-F3: no conversations shows "No conversations yet" and a Find alumni link', async () => {
    const user = userEvent.setup()
    renderApp('/chat', { as: 's4' })
    expect(await screen.findByRole('heading', { name: 'No conversations yet' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Find alumni' }))
    await expectPath('/search')
  })

  it('F-F4: clicking a conversation opens its thread scrolled to the newest message', async () => {
    const user = userEvent.setup()
    renderApp('/chat', { as: 's1' })
    expect(await screen.findByText('Pick a conversation')).toBeInTheDocument()
    const [maria] = await conversationLinks()
    await user.click(maria)
    await expectPath('/chat/a1')
    expect(maria).toHaveAttribute('aria-current', 'page')
    const thread = await log()
    expect(within(thread).getByRole('heading', { name: 'Referral request' })).toBeInTheDocument()
    expect(thread.scrollTop).toBe(thread.scrollHeight)
  })

  it('F-E2: /chat/:userId opens (or creates) the conversation with that user', async () => {
    renderApp('/chat/a2', { as: 's1' })
    expect(await screen.findByText('Start your conversation with David')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /David/ })).toBeInTheDocument()
  })

  it('F-F10: /chat/<your own id> explains you can’t message yourself, and nothing is created', async () => {
    renderApp('/chat/s1', { as: 's1' })
    expect(await screen.findByText(/can't message yourself/)).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: /message/i })).toBeNull()
    // Your other conversations are still listed beside it.
    expect((await conversationLinks()).length).toBeGreaterThan(0)
  })

  it('F-F5: sending a message shows it in the thread and clears the input', async () => {
    const user = userEvent.setup()
    renderApp('/chat/a1', { as: 's1' })
    const input = await screen.findByRole('textbox', { name: 'Write a message to Maria' })
    await user.type(input, 'Thanks again!{Enter}')
    expect(await within(await log()).findByText('Thanks again!')).toBeInTheDocument()
    expect(input).toHaveValue('')
    await waitFor(async () =>
      expect((await getConversation('c1', 'a1')).messages.at(-1).body).toBe('Thanks again!'),
    )
  })

  it('F-F5: Send is disabled for an empty or whitespace-only message', async () => {
    const user = userEvent.setup()
    renderApp('/chat/a1', { as: 's1' })
    const input = await screen.findByRole('textbox', { name: 'Write a message to Maria' })
    const send = screen.getByRole('button', { name: 'Send' })
    expect(send).toBeDisabled()
    await user.type(input, '   ')
    expect(send).toBeDisabled()
    await user.type(input, 'hi')
    expect(send).toBeEnabled()
    // Shift+Enter adds a line instead of sending.
    await user.type(input, '{Shift>}{Enter}{/Shift}there')
    expect(input).toHaveValue('   hi\nthere')
  })

  // F-F6 (failed send → Retry / Delete) is in chat-send-failure.test.jsx, which mocks the API.

  it("F-F7: clicking the other person's name opens their profile", async () => {
    const user = userEvent.setup()
    renderApp('/chat/a1', { as: 's1' })
    await user.click(await screen.findByRole('link', { name: 'Maria Gonzalez, view profile' }))
    await expectPath('/profile/a1')
  })
})

describe('F-F8–F-F9 Referral requests', () => {
  it('F-F8: student sends a referral request and a Pending card appears for both users', async () => {
    const user = userEvent.setup()
    const { unmount } = renderApp('/chat/a5', { as: 's1' })
    await user.click(await screen.findByRole('button', { name: 'Ask for a referral' }))
    const dialog = screen.getByRole('dialog', { name: 'Ask Rachel for a referral' })
    expect(within(dialog).getByRole('textbox', { name: /Company/ })).toHaveValue('Datadog')
    expect(within(dialog).getByRole('textbox', { name: /Role/ })).toHaveFocus()
    await user.type(within(dialog).getByRole('textbox', { name: /Role/ }), 'New Grad SWE')
    await user.click(within(dialog).getByRole('button', { name: 'Send request' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await screen.findByText('Referral request sent to Rachel.')).toBeInTheDocument()
    const card = (await within(await log()).findAllByRole('article')).at(-1)
    expect(card).toHaveTextContent('New Grad SWE')
    expect(card).toHaveTextContent('Pending')
    unmount()

    localStorage.setItem('hc:session', 'a5')
    renderApp('/chat/s1', { as: 'a5' })
    const theirCard = (await within(await log()).findAllByRole('article')).at(-1)
    expect(theirCard).toHaveTextContent('Pending')
    expect(within(theirCard).getByRole('button', { name: 'Accept' })).toBeInTheDocument()
  })

  it('F-F8: a request missing company or role is not sent and shows a field error', async () => {
    const user = userEvent.setup()
    renderApp('/chat/a5', { as: 's1' })
    await user.click(await screen.findByRole('button', { name: 'Ask for a referral' }))
    const dialog = screen.getByRole('dialog')
    await user.clear(within(dialog).getByRole('textbox', { name: /Company/ }))
    await user.click(within(dialog).getByRole('button', { name: 'Send request' }))
    expect(within(dialog).getByText('Enter the company')).toBeInTheDocument()
    expect(within(dialog).getByText('Enter the role you’re applying for')).toBeInTheDocument()
    expect(within(dialog).getByRole('textbox', { name: /Company/ })).toHaveFocus()
    const convo = await getConversation('c2', 's1')
    expect(convo.messages.some((m) => m.type === 'referral_request')).toBe(false)
  })

  it('F-F9: alum Accept/Decline updates the status for both users and hides the buttons', async () => {
    const user = userEvent.setup()
    renderApp('/chat/s1', { as: 'a1' })
    const card = await within(await log()).findByRole('article', { name: 'Referral request' })
    // Decline asks first; "Keep it" changes nothing (IR7).
    await user.click(within(card).getByRole('button', { name: 'Decline' }))
    await user.click(screen.getByRole('button', { name: 'Keep it' }))
    expect(card).toHaveTextContent('Pending')
    await user.click(within(card).getByRole('button', { name: 'Accept' }))
    const updated = await within(await log()).findByRole('article', { name: 'Referral request' })
    await waitFor(() => expect(updated).toHaveTextContent('Accepted'))
    expect(within(updated).queryByRole('button', { name: 'Accept' })).not.toBeInTheDocument()
    const convo = await getConversation('c1', 's1')
    expect(convo.messages.find((m) => m.id === 'm3').referral.status).toBe('accepted')
  })

  it('a referral card on Home carries the post into the chat', async () => {
    const user = userEvent.setup()
    renderApp('/posts/p1', { as: 's1' })
    await user.click(await screen.findByRole('link', { name: 'Message Maria' }))
    expect(await screen.findByText(/About:/)).toHaveTextContent(
      'About: Open to giving referrals at Google at Google',
    )
    await user.click(screen.getByRole('button', { name: 'Ask for a referral' }))
    expect(screen.getByRole('textbox', { name: /Note/ })).toHaveValue(
      'I saw your post “Open to giving referrals at Google” and would love a referral.',
    )
  })
})

// Only alumni send coffee-chat invites; students accept or decline (prototype finding TF2).
// Times are picked in the viewer's local time zone, so expected labels are built the same way.
const localTime = (iso) =>
  new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
const localDate = (iso) => {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

async function fillInvite(
  user,
  { date = '2026-11-25', time = '10:00 AM', length = '45 min' } = {},
) {
  const dateInput = await screen.findByLabelText(/^Date/)
  await user.clear(dateInput)
  if (date) await user.type(dateInput, date)
  if (time) await chooseOption(user, /Start time/, time)
  await user.click(screen.getByRole('radio', { name: length }))
}

describe('F-G1–F-G5 Coffee chat invites', () => {
  it('F-G1: alum opens /schedule/:studentId and sees date, time, duration, description, link', async () => {
    renderApp('/schedule/s1', { as: 'a1' })
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Coffee chat with Alex Chen' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/^Date/)).toHaveAttribute('type', 'date')
    expect(dropdown(/Start time/)).toBeInTheDocument()
    const length = screen.getByRole('group', { name: 'Length' })
    expect(within(length).getAllByRole('radio')).toHaveLength(4)
    expect(within(length).getByRole('radio', { name: '30 min' })).toBeChecked()
    expect(screen.getByRole('textbox', { name: 'Description' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /Meeting link/ })).toBeInTheDocument()
  })

  it('F-G2: no date/time, a past time, or an overlapping time shows Invite Error', async () => {
    const user = userEvent.setup()
    renderApp('/schedule/s2', { as: 'a1' })
    await user.click(await screen.findByRole('button', { name: /Send request/ }))
    expect(screen.getByText(/Invite Error/).parentElement).toHaveTextContent(
      'Invite Error: Pick a date',
    )
    expect(screen.getByLabelText(/^Date/)).toHaveFocus()

    // Earlier today (the test clock is Nov 19, noon UTC).
    await fillInvite(user, { date: '2026-11-18', time: '9:00 AM' })
    await user.click(screen.getByRole('button', { name: /Send request/ }))
    expect((await screen.findByText(/Invite Error/)).parentElement).toHaveTextContent(
      'Pick a time in the future',
    )

    // Overlaps Maria's chat with Alex (mt3, Dec 2), which is flagged before sending.
    const mt3 = '2026-12-02T15:00:00.000Z'
    await fillInvite(user, { date: localDate(mt3), time: localTime(mt3), length: '30 min' })
    expect(screen.getByText(/This overlaps “Coffee chat with Alex Chen”/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Send request/ }))
    expect((await screen.findByText(/Invite Error/)).parentElement).toHaveTextContent(
      /overlaps another coffee chat/,
    )
    expect(currentPath()).toBe('/schedule/s2')
  })

  it('F-G3: a valid invite shows a Request Pending card for both users; alum can cancel it', async () => {
    const user = userEvent.setup()
    const { unmount } = renderApp('/schedule/s2', { as: 'a1' })
    await fillInvite(user)
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Resume review')
    await user.click(screen.getByRole('button', { name: /Send request/ }))
    await expectPath('/chat/s2')
    expect(await screen.findByText('Coffee chat invite sent to Priya.')).toBeInTheDocument()
    const card = await within(await log()).findByRole('article', { name: 'Coffee chat' })
    expect(card).toHaveTextContent('Request Pending')
    expect(card).toHaveTextContent('45 minutes')
    expect(card).toHaveTextContent('Resume review')
    unmount()

    const student = renderApp('/chat/a1', { as: 's2' })
    const theirs = await within(await log()).findByRole('article', { name: 'Coffee chat' })
    expect(theirs).toHaveTextContent('Request Pending')
    expect(within(theirs).getByRole('button', { name: 'Accept' })).toBeInTheDocument()
    student.unmount()

    renderApp('/chat/s2', { as: 'a1' })
    const mine = await within(await log()).findByRole('article', { name: 'Coffee chat' })
    await user.click(within(mine).getByRole('button', { name: 'Cancel request' }))
    await user.click(
      within(screen.getByRole('dialog', { name: 'Cancel this request?' })).getByRole('button', {
        name: 'Cancel request',
      }),
    )
    await waitFor(async () =>
      expect(
        await within(await log()).findByRole('article', { name: 'Coffee chat' }),
      ).toHaveTextContent('Cancelled'),
    )
  })

  it('F-G4: student Accept confirms and adds the chat to both calendars', async () => {
    const user = userEvent.setup()
    // Rachel (a5) invited Alex (s1) to a chat on Dec 9 (seed message m22).
    const { unmount } = renderApp('/chat/a5', { as: 's1' })
    const pending = within(await log())
      .getAllByRole('article', { name: 'Coffee chat' })
      .find((c) => c.textContent.includes('Request Pending'))
    await user.click(within(pending).getByRole('button', { name: 'Accept' }))
    await waitFor(() =>
      expect(
        within(screen.getByRole('log'))
          .getAllByRole('article', { name: 'Coffee chat' })
          .filter((c) => c.textContent.includes('Coffee Chat Confirmed')),
      ).toHaveLength(2),
    )
    unmount()

    for (const [as, name] of [
      ['s1', 'Rachel Levine'],
      ['a5', 'Alex Chen'],
    ]) {
      const view = renderApp('/calendar?date=2026-12-09', { as })
      expect(await screen.findByRole('heading', { name: 'December 2026' })).toBeInTheDocument()
      expect(
        await screen.findByRole('button', {
          name: new RegExp(`Coffee chat with ${name}, Wednesday, December 9`),
        }),
      ).toBeInTheDocument()
      view.unmount()
    }
  })

  it('F-G4: student Decline marks it declined and creates no calendar entry', async () => {
    const user = userEvent.setup()
    renderApp('/chat/a5', { as: 's1' })
    const pending = within(await log())
      .getAllByRole('article', { name: 'Coffee chat' })
      .find((c) => c.textContent.includes('Request Pending'))
    await user.click(within(pending).getByRole('button', { name: 'Decline' }))
    await user.click(screen.getByRole('button', { name: 'Decline chat' }))
    await waitFor(() => expect(screen.getByRole('log')).toHaveTextContent('Request Declined'))
    const meetings = await getMeetings('s1')
    expect(meetings.map((m) => m.id)).toEqual(['mt1', 'mt3'])
  })

  it('F-G5: students see no Schedule Coffee Chat control anywhere', async () => {
    for (const path of ['/profile/a1', '/chat/a1', '/calendar']) {
      const view = renderApp(path, { as: 's1' })
      await screen.findByRole('heading', { level: 1 })
      await new Promise((r) => setTimeout(r, 20))
      expect(screen.queryByRole('link', { name: /Schedule/i })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /Schedule/i })).not.toBeInTheDocument()
      view.unmount()
    }
    renderApp('/schedule/a1', { as: 's1' })
    await waitFor(() => expect(currentPath()).not.toBe('/schedule/a1'))
  })
})

describe('F-H1–F-H4 Calendar', () => {
  it('F-H1: shows the current month with confirmed chats; ‹ / › change month', async () => {
    const user = userEvent.setup()
    renderApp('/calendar', { as: 's1' })
    expect(await screen.findByRole('heading', { name: 'November 2026' })).toBeInTheDocument()
    expect(
      await screen.findByRole('button', {
        name: /Coffee chat with Rachel Levine, Saturday, November 21/,
      }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Next month' }))
    expect(screen.getByRole('heading', { name: 'December 2026' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: /Coffee chat with Maria Gonzalez, Wednesday, December 2/,
      }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Previous month' }))
    await user.click(screen.getByRole('button', { name: 'Previous month' }))
    expect(screen.getByRole('heading', { name: 'October 2026' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Today' }))
    expect(screen.getByRole('heading', { name: 'November 2026' })).toBeInTheDocument()
  })

  it('F-H2: clicking a chat opens a details dialog; Esc closes it and returns focus', async () => {
    const user = userEvent.setup()
    renderApp('/calendar?date=2026-12-02', { as: 's1' })
    const event = await screen.findByRole('button', { name: /Coffee chat with Maria Gonzalez/ })
    await user.click(event)
    const dialog = screen.getByRole('dialog', { name: 'Coffee chat with Maria Gonzalez' })
    expect(dialog).toHaveTextContent('45 minutes')
    expect(dialog).toHaveTextContent('Alex Chen (you)')
    expect(dialog).toHaveTextContent('Google referral process')
    expect(within(dialog).getByRole('link', { name: /meet.google.com/ })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(event).toHaveFocus()
  })

  it('F-H3: Cancel chat + confirm removes it from both calendars; Keep leaves it', async () => {
    const user = userEvent.setup()
    renderApp('/calendar?date=2026-12-02', { as: 's1' })
    await user.click(await screen.findByRole('button', { name: /Coffee chat with Maria Gonzalez/ }))
    await user.click(screen.getByRole('button', { name: 'Cancel chat' }))
    expect(screen.getByRole('dialog', { name: 'Cancel this coffee chat?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Keep' }))
    expect(
      screen.getByRole('dialog', { name: 'Coffee chat with Maria Gonzalez' }),
    ).toBeInTheDocument()
    expect((await getMeetings('s1')).map((m) => m.id)).toContain('mt3')

    await user.click(screen.getByRole('button', { name: 'Cancel chat' }))
    await user.click(screen.getByRole('button', { name: 'Cancel chat' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByText('Coffee chat with Maria Gonzalez cancelled.')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Coffee chat with Maria Gonzalez/ }),
    ).not.toBeInTheDocument()
    expect((await getMeetings('a1')).map((m) => m.id)).not.toContain('mt3')
    const convo = await getConversation('c1', 'a1')
    expect(convo.messages.at(-1).body).toMatch(/cancelled our coffee chat/)
  })

  it('F-H4: alum clicking a day opens Schedule Coffee Chat with that date filled in', async () => {
    const user = userEvent.setup()
    renderApp('/calendar', { as: 'a1' })
    await user.click(
      await screen.findByRole('button', {
        name: 'Schedule a coffee chat on Wednesday, November 25',
      }),
    )
    const dialog = screen.getByRole('dialog', { name: 'Schedule a coffee chat' })
    expect(dialog).toHaveTextContent('Who would you like to meet on Wednesday, November 25?')
    // Students Maria has messaged come first.
    const rows = within(dialog)
      .getAllByRole('button')
      .filter((b) => b.textContent.includes('Messaged'))
    expect(rows.map((r) => r.textContent)).toEqual([
      expect.stringContaining('Jordan Rivera'),
      expect.stringContaining('Alex Chen'),
    ])
    await user.click(rows[1])
    await expectPath('/schedule/s1')
    expect(await screen.findByLabelText(/^Date/)).toHaveValue('2026-11-25')
  })

  it('past days are not schedulable, and students cannot schedule from the calendar', async () => {
    const view = renderApp('/calendar', { as: 'a1' })
    await screen.findByRole('heading', { name: 'November 2026' })
    expect(
      screen.queryByRole('button', { name: /Schedule a coffee chat on Monday, November 16/ }),
    ).toBeNull()
    view.unmount()
    renderApp('/calendar', { as: 's1' })
    await screen.findByRole('heading', { name: 'November 2026' })
    expect(screen.queryByRole('button', { name: /Schedule a coffee chat on/ })).toBeNull()
  })
})

describe('Coffee chat cards link to the calendar', () => {
  it('a pending invite links to its day, and a confirmed one to the calendar', async () => {
    const user = userEvent.setup()
    renderApp('/chat/a5', { as: 's1' })
    const cards = await within(await log()).findAllByRole('article', { name: 'Coffee chat' })
    const confirmed = cards.find((c) => c.textContent.includes('Coffee Chat Confirmed'))
    const pending = cards.find((c) => c.textContent.includes('Request Pending'))
    expect(within(confirmed).getByRole('link', { name: 'View in calendar' })).toHaveAttribute(
      'href',
      `/calendar?date=${localDate('2026-11-21T16:00:00.000Z')}`,
    )
    await user.click(within(pending).getByRole('link', { name: 'See that day in your calendar' }))
    await expectPath('/calendar')
    expect(await screen.findByRole('heading', { name: 'December 2026' })).toBeInTheDocument()
  })
})
