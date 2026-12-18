// Post detail page (/posts/:postId), opened from an Open Referrals card.

import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { getPosts } from '../../src/api'
import { currentPath, renderApp } from '../helpers/renderApp'

const expectPath = (path) => waitFor(() => expect(currentPath()).toBe(path))

describe('Post page', () => {
  it('shows the full post, the deadline, and who posted it', async () => {
    renderApp('/posts/p1', { as: 's1' })
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Open to giving referrals at Google' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/I can refer 2–3 students/)).toBeInTheDocument()
    expect(screen.getByText(/Apply by/)).toHaveTextContent('Apply by Dec 15, 2026 · 26 days left')
    const author = screen.getByRole('complementary', { name: 'Posted by' })
    expect(within(author).getByRole('link', { name: 'Maria Gonzalez' })).toHaveAttribute(
      'href',
      '/profile/a1',
    )
  })

  it('shows the trail Home › author › post', async () => {
    renderApp('/posts/p1', { as: 's1' })
    const trail = await screen.findByRole('navigation', { name: 'Breadcrumb' })
    expect(
      within(trail)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Home', 'Maria Gonzalez', 'Open to giving referrals at Google'])
    expect(within(trail).getByRole('link', { name: 'Maria Gonzalez' })).toHaveAttribute(
      'href',
      '/profile/a1',
    )
  })

  it('Message opens a chat with the alum, and says what it is for', async () => {
    const user = userEvent.setup()
    renderApp('/posts/p1', { as: 's1' })
    const message = await screen.findByRole('link', { name: 'Message Maria' })
    expect(message).toHaveAccessibleDescription('Ask about this opening or request a referral')
    await user.click(message)
    await expectPath('/chat/a1')
  })

  it('clicking an Open Referrals card on Home opens its post page', async () => {
    const user = userEvent.setup()
    renderApp('/home', { as: 's1' })
    const section = await screen.findByRole('region', { name: 'Open Referrals' })
    await user.click(
      within(section).getByRole('link', { name: 'Open to giving referrals at Google' }),
    )
    await expectPath('/posts/p1')
  })

  it('F-C9: the author can delete their own post, after confirming', async () => {
    const user = userEvent.setup()
    renderApp('/posts/p1', { as: 'a1' })
    expect(await screen.findByText('This is your post.')).toBeInTheDocument()
    const author = screen.getByRole('complementary', { name: 'Posted by' })
    expect(within(author).queryByRole('link', { name: /^Message/ })).toBeNull() // no messaging yourself

    await user.click(screen.getByRole('button', { name: 'Delete post' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete this post?' })
    expect(within(dialog).getByRole('button', { name: 'Keep post' })).toHaveFocus()
    await user.click(within(dialog).getByRole('button', { name: 'Delete post' }))

    await expectPath('/home')
    expect((await getPosts()).some((p) => p.id === 'p1')).toBe(false)
  })

  it('F-C9: students and other alumni see no Delete button', async () => {
    const student = renderApp('/posts/p1', { as: 's1' })
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete post' })).toBeNull()
    student.unmount()

    renderApp('/posts/p1', { as: 'a2' })
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete post' })).toBeNull()
  })

  it('an unknown post shows a not-found page', async () => {
    renderApp('/posts/nope', { as: 's1' })
    expect(
      await screen.findByRole('heading', { level: 1, name: 'We couldn’t find that post' }),
    ).toBeInTheDocument()
  })
})
