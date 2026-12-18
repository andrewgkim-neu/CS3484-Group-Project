// Sign in, sign up, verification, reset password, and onboarding (Diagram 1).
// Requirement IDs from docs/REQUIREMENTS.md.

import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { getUser, login, signup, verifyEmail } from '../../src/api'
import { MOCK_VERIFICATION_CODE } from '../../src/constants'
import { chooseOption } from '../helpers/dropdown'
import { currentPath, renderApp } from '../helpers/renderApp'

const expectPath = (path) => waitFor(() => expect(currentPath()).toBe(path))

async function fillLogin(user, email, password) {
  await user.type(await screen.findByLabelText(/Northeastern email/), email)
  await user.type(screen.getByLabelText(/^Password/, { selector: 'input' }), password)
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('F-A1–F-A3 Log in', () => {
  it('F-A1: logs in with valid credentials and goes to /home', async () => {
    const user = userEvent.setup()
    renderApp('/login')
    await fillLogin(user, 'alex.chen@northeastern.edu', 'password')
    await expectPath('/home')
  })

  it('F-A2: a wrong password shows "Wrong email or password", stays put, and keeps the email', async () => {
    const user = userEvent.setup()
    renderApp('/login')
    await fillLogin(user, 'alex.chen@northeastern.edu', 'nope')
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong email or password')
    expect(currentPath()).toBe('/login')
    expect(screen.getByLabelText(/Northeastern email/)).toHaveValue('alex.chen@northeastern.edu')
  })

  it('F-A3: after logging in, you return to the page you first asked for', async () => {
    const user = userEvent.setup()
    renderApp('/calendar')
    await expectPath('/login')
    await fillLogin(user, 'alex.chen@northeastern.edu', 'password')
    await expectPath('/calendar')
  })

  it('empty fields are flagged before anything is sent', async () => {
    const user = userEvent.setup()
    renderApp('/login')
    await user.click(await screen.findByRole('button', { name: 'Sign in' }))
    expect(screen.getByText('Enter your Northeastern email')).toBeVisible()
    expect(screen.getByText('Enter your password')).toBeVisible()
  })
})

describe('F-A4–F-A6 Create account', () => {
  async function startSignup(user, role = 'Student') {
    renderApp('/signup')
    await user.click(await screen.findByText(role))
    await user.click(screen.getByRole('button', { name: 'Continue' }))
  }

  it('F-A4: asks "Are you a… Student / Alumni" and opens the matching form', async () => {
    const user = userEvent.setup()
    await startSignup(user, 'Alumni')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Create an Alumni Account' }),
    ).toHaveFocus()
  })

  it('F-A4: you must pick a role before continuing', async () => {
    const user = userEvent.setup()
    renderApp('/signup')
    await user.click(await screen.findByRole('button', { name: 'Continue' }))
    expect(screen.getByText('Choose Student or Alumni to continue')).toBeVisible()
  })

  it('TF5: Back returns to the role choice', async () => {
    const user = userEvent.setup()
    await startSignup(user)
    await user.click(screen.getByRole('button', { name: '← Back' }))
    expect(screen.getByRole('group', { name: 'Are you a…' })).toBeInTheDocument()
  })

  it('F-A5: a non-Northeastern email shows a field error and nothing is created', async () => {
    const user = userEvent.setup()
    await startSignup(user)
    await user.type(screen.getByLabelText(/Northeastern email/), 'someone@gmail.com')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.getByText('Use your @northeastern.edu email')).toBeVisible()
    expect(currentPath()).toBe('/signup')
  })

  it('F-A6: names the password rule that failed, and catches a mismatched confirmation', async () => {
    const user = userEvent.setup()
    await startSignup(user)
    await user.type(screen.getByLabelText(/^Password/, { selector: 'input' }), 'short')
    await user.type(screen.getByLabelText(/Confirm password/), 'different')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.getByText(/Password needs at least 8 characters/)).toBeVisible()
    expect(screen.getByText('Passwords don’t match')).toBeVisible()
  })

  it('F-A10: an email that already has an account offers "Sign in instead"', async () => {
    const user = userEvent.setup()
    await startSignup(user)
    await user.type(screen.getByLabelText(/Northeastern email/), 'alex.chen@northeastern.edu')
    await user.type(screen.getByLabelText(/First name/), 'Alex')
    await user.type(screen.getByLabelText(/Last name/), 'Again')
    await user.type(screen.getByLabelText(/^Password/, { selector: 'input' }), 'longenough!')
    await user.type(screen.getByLabelText(/Confirm password/), 'longenough!')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    const alert = await screen.findByRole('alert')
    expect(within(alert).getByRole('link', { name: 'Sign in instead' })).toHaveAttribute(
      'href',
      '/login',
    )
  })

  it('a valid account goes to /verify', async () => {
    const user = userEvent.setup()
    await startSignup(user)
    await user.type(screen.getByLabelText(/Northeastern email/), 'new.person@northeastern.edu')
    await user.type(screen.getByLabelText(/First name/), 'New')
    await user.type(screen.getByLabelText(/Last name/), 'Person')
    await user.type(screen.getByLabelText(/^Password/, { selector: 'input' }), 'longenough!')
    await user.type(screen.getByLabelText(/Confirm password/), 'longenough!')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    await expectPath('/verify')
  })
})

describe('F-A7 Email verification', () => {
  async function newAccount(role = 'student') {
    const account = await signup({
      email: `fresh.${role}@northeastern.edu`,
      password: 'longenough!',
      firstName: 'Fresh',
      lastName: 'Person',
      role,
    })
    return account
  }

  it('F-A7: rejects a wrong code with a visible error', async () => {
    const user = userEvent.setup()
    await newAccount()
    renderApp('/verify')
    await user.type(await screen.findByLabelText(/Verification code/), '000000')
    await user.click(screen.getByRole('button', { name: 'Verify email' }))
    expect(await screen.findByText(/That code is incorrect/)).toBeVisible()
  })

  it('F-A7: the mock code continues to step 1 of the right onboarding flow', async () => {
    const user = userEvent.setup()
    await newAccount('alumni')
    renderApp('/verify')
    await user.type(await screen.findByLabelText(/Verification code/), MOCK_VERIFICATION_CODE)
    await user.click(screen.getByRole('button', { name: 'Verify email' }))
    await expectPath('/onboarding/alumni')
  })
})

describe('F-A8 Reset password', () => {
  it('F-A8: a valid new password returns to log in with "Password updated"', async () => {
    const user = userEvent.setup()
    renderApp('/login')
    await user.click(await screen.findByRole('link', { name: 'Forgot your password?' }))
    await user.type(screen.getByLabelText(/Northeastern email/), 'alex.chen@northeastern.edu')
    await user.type(screen.getByLabelText(/^New password/), 'fresh-pass!')
    await user.type(screen.getByLabelText(/Confirm new password/), 'fresh-pass!')
    await user.click(screen.getByRole('button', { name: 'Set new password' }))
    await expectPath('/login')
    expect(await screen.findByText(/Password updated/)).toBeVisible()
    expect((await login('alex.chen@northeastern.edu', 'fresh-pass!')).id).toBe('s1')
  })

  it('F-A8: a mismatch or broken rule keeps you on the form with the reason', async () => {
    const user = userEvent.setup()
    renderApp('/reset-password')
    await user.type(
      await screen.findByLabelText(/Northeastern email/),
      'alex.chen@northeastern.edu',
    )
    await user.type(screen.getByLabelText(/^New password/), 'nospecial1')
    await user.type(screen.getByLabelText(/Confirm new password/), 'other')
    await user.click(screen.getByRole('button', { name: 'Set new password' }))
    expect(screen.getByText(/special character/, { selector: '.field__error' })).toBeVisible()
    expect(screen.getByText('Passwords don’t match')).toBeVisible()
    expect(currentPath()).toBe('/reset-password')
  })
})

describe('F-B1–F-B8 Onboarding', () => {
  async function verifiedAccount(role) {
    const account = await signup({
      email: `onboard.${role}@northeastern.edu`,
      password: 'longenough!',
      firstName: 'Jamie',
      lastName: 'Rivera',
      role,
    })
    await verifyEmail(account.id, MOCK_VERIFICATION_CODE)
    return account
  }
  const next = (user) => user.click(screen.getByRole('button', { name: 'Next' }))

  it('F-B3: a student completes 3 steps, everything is saved, and lands on /home', async () => {
    const user = userEvent.setup()
    const account = await verifiedAccount('student')
    renderApp('/onboarding/student')
    expect(await screen.findByText('Step 1 of 3')).toBeInTheDocument()
    expect(screen.getByLabelText(/First name/)).toHaveValue('Jamie') // from sign-up
    await user.type(screen.getByLabelText(/Bio/), 'Second-year looking for a data co-op.')
    await next(user)

    expect(await screen.findByRole('heading', { level: 1, name: 'Education' })).toHaveFocus()
    await chooseOption(user, 'Major', 'Data Science')
    await user.type(screen.getByLabelText(/Graduation year/), '2028')
    await next(user)

    expect(await screen.findByText('Step 3 of 3')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Target companies'), 'Spotify{Enter}')
    await user.click(screen.getByRole('button', { name: 'Finish' }))

    await expectPath('/home')
    expect(await getUser(account.id)).toMatchObject({
      onboarded: true,
      major: 'Data Science',
      gradYear: 2028,
      bio: 'Second-year looking for a data co-op.',
      targetCompanies: ['Spotify'],
    })
  })

  it('F-B2: Next with an empty required field stays on the step and focuses it', async () => {
    const user = userEvent.setup()
    await verifiedAccount('student')
    renderApp('/onboarding/student')
    await screen.findByText('Step 1 of 3')
    await next(user)
    await screen.findByText('Step 2 of 3')
    await next(user) // Education, nothing filled in
    expect(await screen.findByText('Major is required')).toBeVisible()
    expect(screen.getByText('Step 2 of 3')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: /Major/ })).toHaveFocus()
  })

  it('F-B1: Back returns to the previous step with your answers kept', async () => {
    const user = userEvent.setup()
    await verifiedAccount('student')
    renderApp('/onboarding/student')
    await user.type(await screen.findByLabelText(/Bio/), 'Kept bio')
    await next(user)
    await user.click(await screen.findByRole('button', { name: '← Back' }))
    expect(await screen.findByLabelText(/Bio/)).toHaveValue('Kept bio')
  })

  it('F-B4 / F-B6: an alum completes 5 steps, ending with a one-choice networking status', async () => {
    const user = userEvent.setup()
    const account = await verifiedAccount('alumni')
    renderApp('/onboarding/alumni')
    expect(await screen.findByText('Step 1 of 5')).toBeInTheDocument()
    await chooseOption(user, 'Major', 'Computer Science')
    await user.type(screen.getByLabelText(/Graduation year/), '2015')
    await next(user)

    expect(await screen.findByRole('heading', { level: 1, name: 'Work History' })).toBeVisible()
    await user.type(screen.getByLabelText(/^Job title/), 'Staff Engineer')
    await user.type(screen.getByLabelText(/^Company/), 'Acme')
    await next(user)
    await next(user) // Skills (optional)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Contact Information' }),
    ).toBeVisible()
    expect(screen.getByRole('combobox', { name: 'Platform' })).toBeInTheDocument() // TF4
    await next(user)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Networking Status' }),
    ).toBeVisible()
    expect(screen.getAllByRole('radio')).toHaveLength(3)
    await user.click(screen.getByRole('radio', { name: /Open to referrals/ }))
    await user.click(screen.getByRole('button', { name: 'Finish' }))

    await expectPath('/home')
    expect(await getUser(account.id)).toMatchObject({
      onboarded: true,
      major: 'Computer Science',
      currentTitle: 'Staff Engineer',
      currentCompany: 'Acme',
      networkingStatus: 'open_to_referrals',
    })
  })
})
