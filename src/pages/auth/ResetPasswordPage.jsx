import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { resetPassword } from '../../api'
import { Button, PasswordField, TextField } from '../../components'
import { paths } from '../../routes'
import { passwordError } from '../../utils/password'
import AuthLayout from './AuthLayout'

/**
 * /reset-password (F-A8, Diagram 1 "Reset Your Password"): a new password,
 * typed twice, that meets the rules. Success → back to Log in with a notice;
 * a mismatch or broken rule keeps you on the form with the reason.
 */
export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }))
    setErrors((errs) => ({ ...errs, [key]: undefined }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = Object.fromEntries(
      Object.entries({
        email: form.email.trim() ? '' : 'Enter the email for your account',
        password: passwordError(form.password),
        confirm: form.confirm !== form.password ? 'Passwords don’t match' : '',
      }).filter(([, m]) => m),
    )
    setErrors(next)
    if (Object.keys(next).length) return
    setBusy(true)
    try {
      await resetPassword(form.email, form.password)
      navigate(paths.login, {
        replace: true,
        state: { notice: 'Password updated. Sign in with your new password.' },
      })
    } catch (err) {
      setBusy(false)
      setErrors(
        err.status === 404 ? { email: 'No account uses that email' } : { password: err.message },
      )
    }
  }

  return (
    <AuthLayout title="Reset your password" subtitle="Choose a new password for your account.">
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <TextField
          label="Northeastern email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={form.email}
          onChange={set('email')}
          error={errors.email}
          required
        />
        <PasswordField
          label="New password"
          autoComplete="new-password"
          value={form.password}
          onChange={set('password')}
          error={errors.password}
          showRules
          required
        />
        <PasswordField
          label="Confirm new password"
          autoComplete="new-password"
          value={form.confirm}
          onChange={set('confirm')}
          error={errors.confirm}
          required
        />
        <Button type="submit" size="lg" loading={busy} fullWidth>
          Set new password
        </Button>
      </form>
      <p className="auth-links">
        <Link to={paths.login}>← Back to log in</Link>
      </p>
    </AuthLayout>
  )
}
