import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { sendVerificationCode, verifyEmail } from '../../api'
import { Button, TextField } from '../../components'
import { MOCK_VERIFICATION_CODE } from '../../constants'
import { useSession } from '../../context/SessionContext'
import { onboardingPathFor, paths } from '../../routes'
import AuthLayout from './AuthLayout'

/**
 * /verify (F-A7): enter the 6-digit code "emailed" to you. A wrong code says
 * so; the right one (always 123456 in this demo) continues to onboarding.
 */
export default function VerifyEmailPage() {
  const { user, refreshUser, logout } = useSession()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  if (user.emailVerified) return <Navigate to={onboardingPathFor(user.role)} replace />

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter the 6-digit code from the email')
      return
    }
    setBusy(true)
    try {
      await verifyEmail(user.id, code)
      await refreshUser()
      navigate(onboardingPathFor(user.role), { replace: true })
    } catch (err) {
      setError(
        err.message === 'That code is incorrect'
          ? 'That code is incorrect. Try again.'
          : err.message,
      )
      setBusy(false)
    }
  }

  const resend = async () => {
    setStatus('')
    await sendVerificationCode(user.email)
    setStatus(`We sent a new code to ${user.email}.`)
  }

  return (
    <AuthLayout
      title="Check your email"
      subtitle={
        <>
          We sent a 6-digit code to <strong>{user.email}</strong>. Enter it to confirm this is your
          Northeastern account.
        </>
      }
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <TextField
          label="Verification code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(e) => {
            setCode(e.target.value.replace(/\D/g, ''))
            setError('')
          }}
          error={error}
          required
        />
        <Button type="submit" size="lg" loading={busy} fullWidth>
          Verify email
        </Button>
      </form>
      <div className="auth-links">
        <button type="button" className="link-button" onClick={resend}>
          Send a new code
        </button>
        <button
          type="button"
          className="link-button"
          onClick={() => logout({ redirectTo: paths.landing })}
        >
          Use a different account
        </button>
      </div>
      <p className="auth-notice" role="status" hidden={!status}>
        {status}
      </p>
      <p className="auth-demo">
        Demo: the code is always <strong>{MOCK_VERIFICATION_CODE}</strong>.
      </p>
    </AuthLayout>
  )
}
