// Lok Ye: your own profile and inline editing (/me, /me/edit).
// Requirements F-E6 – F-E11 in docs/REQUIREMENTS.md.

import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { getUser } from '../../src/api'
import { renderApp } from '../helpers/renderApp'
import { chooseOption, dropdown } from '../helpers/dropdown'

async function openMyProfile(as = 's1', route = '/me') {
  // applyAccept: false lets tests "upload" files the input's accept= would filter out
  const user = userEvent.setup({ applyAccept: false })
  const view = renderApp(route, { as })
  await screen.findByRole('heading', { level: 1 })
  return { user, ...view }
}

const section = (title) => screen.getByRole('heading', { level: 2, name: title }).closest('section')
const form = (title) => screen.getByRole('form', { name: `Edit ${title}` })

describe('F-E6–F-E7 My profile', () => {
  it('F-E6: every student section has a visible text Edit button', async () => {
    await openMyProfile('s1')
    for (const title of [
      'Personal Info',
      'Education',
      'Work History',
      'Career Goals',
      'Skills',
      'Resume & Links',
    ]) {
      expect(screen.getByRole('button', { name: `Edit ${title}` })).toBeVisible()
    }
  })

  it('F-E6: alumni also get Current Role and Networking Preferences', async () => {
    await openMyProfile('a1')
    expect(screen.getByRole('button', { name: 'Edit Current Role' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Edit Networking Preferences' })).toBeVisible()
  })

  it('shows your own private details, like your email', async () => {
    await openMyProfile('s1')
    expect(within(section('Personal Info')).getByText('alex.chen@northeastern.edu')).toBeVisible()
  })

  it('/me/edit opens Personal Info for editing with focus in the first field', async () => {
    await openMyProfile('s1', '/me/edit')
    expect(await screen.findByRole('form', { name: 'Edit Personal Info' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText(/First name/)).toHaveFocus())
  })

  // F-E7 (Profile menu → View/Edit Profile) is tested in tests/routing/routing.test.jsx.
  // F-E7 "Edit Profile Here" in Settings is tested in settings.test.jsx.
})

describe('F-E8–F-E9 Saving a section', () => {
  it('F-E8: Save shows the new values and "Saved", and the change persists', async () => {
    const { user, unmount } = await openMyProfile('s1')
    await user.click(screen.getByRole('button', { name: 'Edit Personal Info' }))
    const bio = within(form('Personal Info')).getByLabelText(/Bio/)
    await user.clear(bio)
    await user.type(bio, 'Looking for a summer co-op in infrastructure.')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(
      await within(section('Personal Info')).findByText(
        'Looking for a summer co-op in infrastructure.',
      ),
    ).toBeVisible()
    expect(within(section('Personal Info')).getByRole('status')).toHaveTextContent('Saved')
    expect(screen.queryByRole('form', { name: 'Edit Personal Info' })).not.toBeInTheDocument()
    expect((await getUser('s1')).bio).toBe('Looking for a summer co-op in infrastructure.')

    // Still there after leaving and coming back
    unmount()
    await openMyProfile('s1')
    expect(screen.getByText('Looking for a summer co-op in infrastructure.')).toBeVisible()
  })

  it('F-E8: after saving, focus returns to that section’s Edit button', async () => {
    const { user } = await openMyProfile('s1')
    await user.click(screen.getByRole('button', { name: 'Edit Skills' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Edit Skills' })).toHaveFocus())
  })

  it('F-E8: only one section is editable at a time', async () => {
    const { user } = await openMyProfile('s1')
    await user.click(screen.getByRole('button', { name: 'Edit Education' }))
    expect(screen.getByRole('button', { name: 'Edit Skills' })).toBeDisabled()
    expect(screen.getAllByRole('form')).toHaveLength(1)
  })

  it('F-E9: saving with an empty required field shows the error and keeps your other edits', async () => {
    const { user } = await openMyProfile('s1')
    await user.click(screen.getByRole('button', { name: 'Edit Personal Info' }))
    const firstName = screen.getByLabelText(/First name/)
    const bio = screen.getByLabelText(/Bio/)
    await user.clear(firstName)
    await user.clear(bio)
    await user.type(bio, 'Edited bio')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('First name is required')).toBeVisible()
    expect(firstName).toHaveAttribute('aria-invalid', 'true')
    expect(firstName).toHaveFocus()
    expect(bio).toHaveValue('Edited bio') // other edit kept
    expect(form('Personal Info')).toBeInTheDocument() // still editing
    expect((await getUser('s1')).firstName).toBe('Alex') // nothing saved
  })

  it('F-E9: an invalid graduation year is rejected', async () => {
    const { user } = await openMyProfile('s1')
    await user.click(screen.getByRole('button', { name: 'Edit Education' }))
    const year = screen.getByLabelText(/Graduation year/)
    await user.clear(year)
    await user.type(year, '27')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText(/4-digit year/)).toBeVisible()
  })

  it('F-E9: links must be full URLs', async () => {
    const { user } = await openMyProfile('s1')
    await user.click(screen.getByRole('button', { name: 'Edit Resume & Links' }))
    const firstLink = screen.getByRole('group', { name: 'Link 1' })
    const url = within(firstLink).getByLabelText('URL')
    await user.clear(url)
    await user.type(url, 'linkedin.com/in/alex')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText(/Enter a full link/)).toBeVisible()
  })

  it('F-B7: links use a Platform dropdown (not "Type"), and you can add another', async () => {
    const { user } = await openMyProfile('s1')
    await user.click(screen.getByRole('button', { name: 'Edit Resume & Links' }))
    expect(screen.getAllByRole('combobox', { name: 'Platform' })).toHaveLength(2) // LinkedIn, GitHub
    expect(screen.queryByLabelText('Type')).toBeNull()
    await user.click(screen.getByRole('button', { name: '+ Add a link' }))
    const third = screen.getByRole('group', { name: 'Link 3' })
    await user.type(within(third).getByLabelText('URL'), 'https://alexchen.dev')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await within(section('Resume & Links')).findByText('alexchen.dev')).toBeVisible()
  })

  it('F-B8 (reused in editing): a non-PDF resume is rejected; a PDF shows its name', async () => {
    const { user } = await openMyProfile('s1')
    await user.click(screen.getByRole('button', { name: 'Edit Resume & Links' }))
    const input = within(form('Resume & Links')).getByLabelText('Resume')
    await user.upload(input, new File(['img'], 'photo.png', { type: 'image/png' }))
    expect(await screen.findByText('Upload your resume as a PDF')).toBeVisible()

    await user.upload(input, new File(['pdf'], 'new_resume.pdf', { type: 'application/pdf' }))
    expect(screen.queryByText('Upload your resume as a PDF')).not.toBeInTheDocument()
    const resumeForm = form('Resume & Links')
    expect(within(resumeForm).getByText(/new_resume\.pdf/)).toHaveTextContent(
      'Current file: new_resume.pdf',
    )
    // The file card can remove it again, which brings back the drop zone.
    await user.click(within(resumeForm).getByRole('button', { name: 'Remove new_resume.pdf' }))
    expect(within(resumeForm).getByText(/Drag your file here/)).toBeInTheDocument()
    await user.upload(input, new File(['pdf'], 'new_resume.pdf', { type: 'application/pdf' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await within(section('Resume & Links')).findByText('new_resume.pdf')).toBeVisible()
  })

  it('F-B5 (reused in editing): add and remove work history positions', async () => {
    const { user } = await openMyProfile('s1')
    await user.click(screen.getByRole('button', { name: 'Edit Work History' }))
    await user.click(screen.getByRole('button', { name: '+ Add position' }))
    const second = screen.getByRole('group', { name: 'Position 2' })

    // An empty new position can't be saved
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await within(second).findByText('Job title is required')).toBeVisible()

    await user.type(within(second).getByLabelText(/Job title/), 'Research Assistant')
    await user.type(within(second).getByLabelText(/Company/), 'Khoury College')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    const saved = await within(section('Work History')).findByText(/Research Assistant/)
    expect(saved).toHaveTextContent('Research Assistant at Khoury College')
    expect((await getUser('s1')).workHistory).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: 'Edit Work History' }))
    await user.click(screen.getByRole('button', { name: 'Remove position 2' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(async () => expect((await getUser('s1')).workHistory).toHaveLength(1))
  })

  it('alumni can set a networking status (one choice) and hide their profile from students', async () => {
    const { user } = await openMyProfile('a1')
    await user.click(screen.getByRole('button', { name: 'Edit Networking Preferences' }))
    expect(screen.getAllByRole('radio')).toHaveLength(3)
    const chat = screen.getByRole('radio', { name: /Open to chat/ })
    expect(chat).toHaveAccessibleDescription(/can’t give referrals/)
    await user.click(chat)
    expect(screen.getByRole('radio', { name: /Open to referrals/ })).not.toBeChecked()
    await user.click(screen.getByLabelText('Students can view my profile'))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('Your profile is hidden from students.')).toBeVisible()
    expect(await getUser('a1')).toMatchObject({
      networkingStatus: 'open_to_chat',
      profileVisibleToStudents: false,
    })
  })
})

describe('F-E10 Cancelling an edit', () => {
  it('F-E10: Cancel with unsaved changes asks "Discard changes?"', async () => {
    const { user } = await openMyProfile('s1')
    await user.click(screen.getByRole('button', { name: 'Edit Education' }))
    await chooseOption(user, 'Minor', 'Physics')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    const dialog = screen.getByRole('dialog', { name: 'Discard changes?' })
    expect(within(dialog).getByRole('button', { name: 'Keep editing' })).toHaveFocus()

    // Keep editing → the edit is still there
    await user.click(within(dialog).getByRole('button', { name: 'Keep editing' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(dropdown('Minor')).toHaveTextContent('Physics')

    // Discard → back to the saved value, and nothing was saved
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await user.click(screen.getByRole('button', { name: 'Discard' }))
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
    expect(within(section('Education')).getByText('Business Administration')).toBeVisible()
    expect((await getUser('s1')).minor).toBe('Business Administration')
  })

  it('F-E10 / IR11: Esc closes the dialog and keeps you editing', async () => {
    const { user } = await openMyProfile('s1')
    await user.click(screen.getByRole('button', { name: 'Edit Skills' }))
    await user.type(within(form('Skills')).getByLabelText('Skills'), 'Rust{Enter}')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(form('Skills')).toBeInTheDocument()
  })

  it('IR11: Tab stays inside the dialog', async () => {
    const { user } = await openMyProfile('s1')
    await user.click(screen.getByRole('button', { name: 'Edit Skills' }))
    await user.type(within(form('Skills')).getByLabelText('Skills'), 'Rust{Enter}')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    const dialog = screen.getByRole('dialog')
    await user.tab()
    expect(within(dialog).getByRole('button', { name: 'Discard' })).toHaveFocus()
    await user.tab()
    expect(within(dialog).getByRole('button', { name: 'Keep editing' })).toHaveFocus()
  })

  it('F-E10: with no changes, Cancel closes right away', async () => {
    const { user } = await openMyProfile('s1')
    await user.click(screen.getByRole('button', { name: 'Edit Skills' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
  })
})

describe('F-E11 Nav bar stays in sync', () => {
  it('F-E11: a saved name change updates the nav bar without a reload', async () => {
    const { user } = await openMyProfile('s1')
    await user.click(screen.getByRole('button', { name: 'Edit Personal Info' }))
    const firstName = screen.getByLabelText(/First name/)
    await user.clear(firstName)
    await user.type(firstName, 'Alexandra')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(await within(nav).findByText('Alexandra')).toBeVisible()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Alexandra Chen')
  })
})
