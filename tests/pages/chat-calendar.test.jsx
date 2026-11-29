// Christina: messaging, referral requests, coffee chats, and calendar.
// Each describe/it name starts with its requirement ID from docs/REQUIREMENTS.md.
// Replace each it.todo with a real test as you build the page. See auth.test.jsx
// for an example.

import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { getConversation } from '../../src/api'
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
describe('F-G1–F-G5 Coffee chat invites', () => {
  it.todo('F-G1: alum opens /schedule/:studentId and sees date, time, duration, description, link')
  it.todo('F-G2: no date/time, a past time, or an overlapping time shows Invite Error')
  it.todo('F-G3: a valid invite shows a Request Pending card for both users; alum can cancel it')
  it.todo('F-G4: student Accept confirms and adds the chat to both calendars')
  it.todo('F-G4: student Decline marks it declined and creates no calendar entry')
  it.todo('F-G5: students see no Schedule Coffee Chat control anywhere')
})

describe('F-H1–F-H4 Calendar', () => {
  it.todo('F-H1: shows the current month with confirmed chats; ‹ / › change month')
  it.todo('F-H2: clicking a chat opens a details dialog; Esc closes it and returns focus')
  it.todo('F-H3: Cancel chat + confirm removes it from both calendars; Keep leaves it')
  it.todo('F-H4: alum clicking a day opens Schedule Coffee Chat with that date filled in')
})
