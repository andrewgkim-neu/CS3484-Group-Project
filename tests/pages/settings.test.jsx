// Settings (/settings): F-E7, F-I1–F-I3.

import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { getUser, login, searchAlumni } from '../../src/api'
import { currentPath, renderApp } from '../helpers/renderApp'
import { chooseOption } from '../helpers/dropdown'

const expectPath = (path) => waitFor(() => expect(currentPath()).toBe(path))
const section = (name) => screen.findByRole('region', { name })

describe('Settings', () => {
  it('is reachable from the profile menu and names the tab', async () => {
    const user = userEvent.setup()
    renderApp('/home', { as: 's1' })
    await user.click(await screen.findByRole('button', { name: /Alex/ }))
    await user.click(screen.getByRole('link', { name: 'Settings' }))
    await expectPath('/settings')
    expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument()
    expect(document.title).toBe('Settings · AlumNU')
  })

  it('F-E7: Edit Profile Here opens /me', async () => {
    const user = userEvent.setup()
    renderApp('/settings', { as: 's1' })
    await user.click(await screen.findByRole('link', { name: 'Edit Profile Here' }))
    await expectPath('/me')
  })
})

describe('F-I1 Change password', () => {
  const fill = async (user, { current, next, confirm = next }) => {
    const form = await section('Change password')
    if (current) await user.type(within(form).getByLabelText(/^Current password/), current)
    if (next) await user.type(within(form).getByLabelText(/^New password/), next)
    if (confirm) await user.type(within(form).getByLabelText(/^Confirm new password/), confirm)
    await user.click(within(form).getByRole('button', { name: 'Update password' }))
    return form
  }

  it('F-I1: the correct current password and a valid new one shows "Password updated"', async () => {
    const user = userEvent.setup()
    renderApp('/settings', { as: 's1' })
    const form = await fill(user, { current: 'password', next: 'new-pass!1' })
    expect(await within(form).findByText('Password updated')).toBeInTheDocument()
    expect(within(form).getByLabelText(/^Current password/)).toHaveValue('')
    await expect(login('alex.chen@northeastern.edu', 'new-pass!1')).resolves.toBeTruthy()
  })

  it('F-I1: a wrong current password shows Password Error and changes nothing', async () => {
    const user = userEvent.setup()
    renderApp('/settings', { as: 's1' })
    const form = await fill(user, { current: 'nope', next: 'new-pass!1' })
    expect(await within(form).findByText(/Password Error/)).toBeInTheDocument()
    expect(within(form).getByLabelText(/^Current password/)).toHaveFocus()
    await expect(login('alex.chen@northeastern.edu', 'password')).resolves.toBeTruthy()
  })

  it('F-I1: a mismatch or a rule failure shows Password Error', async () => {
    const user = userEvent.setup()
    renderApp('/settings', { as: 's1' })
    let form = await fill(user, { current: 'password', next: 'new-pass!1', confirm: 'other!123' })
    expect(within(form).getByText(/Password Error/).parentElement).toHaveTextContent(
      'The new passwords don’t match',
    )
    await user.clear(within(form).getByLabelText(/^New password/))
    await user.clear(within(form).getByLabelText(/^Confirm new password/))
    form = await fill(user, { next: 'short', confirm: 'short' })
    expect(within(form).getByText(/Password Error/).parentElement).toHaveTextContent(
      /at least 8 characters/,
    )
  })
})

describe('F-I2 Preferences save immediately', () => {
  it('F-I2: turning off profile privacy saves, shows Saved, and hides the alum from search', async () => {
    const user = userEvent.setup()
    const { unmount } = renderApp('/settings', { as: 'a1' })
    const privacy = await section('Privacy')
    const toggle = within(privacy).getByRole('switch', { name: 'Show my profile to students' })
    expect(toggle).toHaveAttribute('aria-checked', 'true')
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-checked', 'false')
    expect(await within(privacy).findByText('Saved')).toBeInTheDocument()
    expect((await searchAlumni({})).map((a) => a.id)).not.toContain('a1')
    unmount()

    // Still off after "reloading".
    renderApp('/settings', { as: 'a1' })
    expect(
      within(await section('Privacy')).getByRole('switch', { name: 'Show my profile to students' }),
    ).toHaveAttribute('aria-checked', 'false')
  })

  it('F-I2: time zone and default chat length are saved and used', async () => {
    const user = userEvent.setup()
    const { unmount } = renderApp('/settings', { as: 'a1' })
    await section('Time and coffee chats')
    await chooseOption(user, 'Time zone', /Pacific Time/)
    await user.click(screen.getByRole('radio', { name: '45 min' }))
    await waitFor(async () =>
      expect((await getUser('a1')).settings).toMatchObject({
        timeZone: 'America/Los_Angeles',
        meetingLength: 45,
      }),
    )
    unmount()

    renderApp('/schedule/s1', { as: 'a1' })
    expect(await screen.findByRole('radio', { name: '45 min' })).toBeChecked()
  })

  it('F-I2: the chosen time zone changes how times are shown', async () => {
    const user = userEvent.setup()
    const { unmount } = renderApp('/settings', { as: 's1' })
    await section('Time')
    await chooseOption(user, 'Time zone', /^UTC$/)
    await waitFor(async () => expect((await getUser('s1')).settings.timeZone).toBe('UTC'))
    unmount()
    // mt3 is 15:00 UTC on Dec 2.
    renderApp('/calendar?date=2026-12-02', { as: 's1' })
    expect(
      await screen.findByRole('button', {
        name: /Maria Gonzalez, Wednesday, December 2 at 3:00 PM/,
      }),
    ).toBeInTheDocument()
  })

  it('F-I2: accessibility switches apply to the whole page', async () => {
    const user = userEvent.setup()
    renderApp('/settings', { as: 's1' })
    const a11y = await section('Accessibility')
    await user.click(within(a11y).getByRole('switch', { name: 'Larger text' }))
    await waitFor(() => expect(document.documentElement).toHaveAttribute('data-large-text'))
    await user.click(within(a11y).getByRole('switch', { name: 'Reduce motion' }))
    await waitFor(() => expect(document.documentElement).toHaveAttribute('data-reduce-motion'))
    await user.click(within(a11y).getByRole('switch', { name: 'Larger text' }))
    await waitFor(() => expect(document.documentElement).not.toHaveAttribute('data-large-text'))
  })
})

describe('F-I3 Delete account', () => {
  it('F-I3: Cancel closes the dialog with no change', async () => {
    const user = userEvent.setup()
    renderApp('/settings', { as: 's1' })
    await user.click(await screen.findByRole('button', { name: 'Delete Account' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete account?' })
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await expect(getUser('s1')).resolves.toBeTruthy()
  })

  it('F-I3: Delete removes the account, logs out to /login, and the old login fails', async () => {
    const user = userEvent.setup()
    renderApp('/settings', { as: 's1' })
    await user.click(await screen.findByRole('button', { name: 'Delete Account' }))
    await user.click(
      within(screen.getByRole('dialog', { name: 'Delete account?' })).getByRole('button', {
        name: 'Delete',
      }),
    )
    await expectPath('/login')
    expect(await screen.findByText('Your account was deleted.')).toBeInTheDocument()
    await expect(login('alex.chen@northeastern.edu', 'password')).rejects.toThrow()
  })
})
