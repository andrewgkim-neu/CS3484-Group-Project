import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { isNortheasternEmail } from '../../api'
import { Button, ChoiceCards, PasswordField, TextField } from '../../components'
import { NU_EMAIL_DOMAIN, ROLES } from '../../constants'
import { useSession } from '../../context/SessionContext'
import { paths } from '../../routes'
import { passwordError } from '../../utils/password'
import AuthLayout from './AuthLayout'

const ROLE_OPTIONS = [
  {
    value: ROLES.STUDENT,
    label: 'Student',
    description: 'Find alumni in your field and ask for advice or referrals.',
    icon: 'student',
  },
  {
    value: ROLES.ALUMNI,
    label: 'Alumni',
    description: 'Help students with advice, referrals, and coffee chats.',
    icon: 'briefcase',
  },
]

const EMPTY = { email: '', firstName: '', lastName: '', password: '', confirm: '' }

/** Client-side checks that mirror the API (F-A5, F-A6). */
function validate(form) {
  const errors = {
    email: !form.email.trim()
      ? 'Enter your email'
      : !isNortheasternEmail(form.email)
        ? `Use your ${NU_EMAIL_DOMAIN} email`
        : '',
    firstName: form.firstName.trim() ? '' : 'First name is required',
    lastName: form.lastName.trim() ? '' : 'Last name is required',
    password: passwordError(form.password),
    confirm: form.confirm !== form.password ? 'Passwords don’t match' : '',
  }
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message))
}

/**
 * /signup (Diagram 1 "Create Account"):
 *   1. "Are you a… Student / Alumni" (F-A4)
 *   2. Account form for that role, with a Back button (TF5)
 *   F-A5 non-Northeastern email and F-A6 password rules are checked as you go;
 *   an email that already has an account offers "Sign in instead".
 *   Success → /verify (F-A7).
 */
export default function SignupPage() {
  const { signup } = useSession()
  const navigate = useNavigate()
  const [step, setStep] = useState('role')
  const [role, setRole] = useState('')
  const [roleError, setRoleError] = useState('')
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [duplicate, setDuplicate] = useState(false)
  const [busy, setBusy] = useState(false)

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }))
    setErrors((errs) => ({ ...errs, [key]: undefined }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = validate(form)
    setErrors(next)
    setDuplicate(false)
    if (Object.keys(next).length) return
    setBusy(true)
    try {
      await signup({ ...form, role })
      navigate(paths.verify, { replace: true })
    } catch (err) {
      setBusy(false)
      if (err.status === 409) setDuplicate(true)
      else setErrors({ email: err.message })
    }
  }

  if (step === 'role') {
    return (
      <AuthLayout title="Create an account" subtitle="Tell us who you are so we can set things up.">
        <form
          className="auth-form"
          onSubmit={(e) => {
            e.preventDefault()
            if (!role) {
              setRoleError('Choose Student or Alumni to continue')
              return
            }
            setStep('account')
          }}
        >
          <ChoiceCards
            legend="Are you a…"
            name="role"
            options={ROLE_OPTIONS}
            value={role}
            onChange={(value) => {
              setRole(value)
              setRoleError('')
            }}
            error={roleError}
          />
          <Button type="submit" size="lg" fullWidth>
            Continue
          </Button>
        </form>
        <p className="auth-links">
          <span>
            Already have an account? <Link to={paths.login}>Log in</Link>
          </span>
        </p>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title={role === ROLES.ALUMNI ? 'Create an Alumni Account' : 'Create a Student Account'}
      subtitle="Use your Northeastern email. We’ll send a code to confirm it."
      focusKey={step}
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {duplicate && (
          <p className="auth-alert" role="alert">
            An account with this email already exists. <Link to={paths.login}>Sign in instead</Link>
          </p>
        )}
        <TextField
          label="Northeastern email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder={`you${NU_EMAIL_DOMAIN}`}
          value={form.email}
          onChange={set('email')}
          error={errors.email}
          required
        />
        <div className="auth-form__row">
          <TextField
            label="First name"
            autoComplete="given-name"
            value={form.firstName}
            onChange={set('firstName')}
            error={errors.firstName}
            required
          />
          <TextField
            label="Last name"
            autoComplete="family-name"
            value={form.lastName}
            onChange={set('lastName')}
            error={errors.lastName}
            required
          />
        </div>
        <PasswordField
          label="Password"
          autoComplete="new-password"
          value={form.password}
          onChange={set('password')}
          error={errors.password}
          showRules
          required
        />
        <PasswordField
          label="Confirm password"
          autoComplete="new-password"
          value={form.confirm}
          onChange={set('confirm')}
          error={errors.confirm}
          required
        />
        <div className="auth-form__actions auth-form__actions--split">
          <Button variant="ghost" onClick={() => setStep('role')}>
            ← Back
          </Button>
          <Button type="submit" size="lg" loading={busy}>
            Create account
          </Button>
        </div>
      </form>
    </AuthLayout>
  )
}
