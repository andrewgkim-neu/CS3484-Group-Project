import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Button, PasswordField, TextField } from '../../components'
import { useSession } from '../../context/SessionContext'
import { paths } from '../../routes'
import AuthLayout from './AuthLayout'

/**
 * /login (Diagram 1 "Login"): email + password.
 *   F-A1 valid sign-in → the page you asked for, or /home
 *   F-A2 wrong email/password → "Wrong email or password", email kept
 *   Links to Reset Password and Create Account.
 */
export default function LoginPage() {
  const { login } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = {
      email: email.trim() ? '' : 'Enter your Northeastern email',
      password: password ? '' : 'Enter your password',
    }
    setErrors(next)
    setFormError('')
    if (next.email || next.password) return
    setBusy(true)
    try {
      await login(email, password)
      const from = location.state?.from?.pathname
      navigate(from && from !== paths.login ? from : paths.home, { replace: true })
    } catch {
      setFormError('Wrong email or password. Check them and try again.')
      setPassword('')
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Log in to AlumNU" subtitle="Welcome back! Sign in with your school email.">
      {location.state?.notice && (
        <p className="auth-notice" role="status">
          {location.state.notice}
        </p>
      )}
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {formError && (
          <p className="auth-alert" role="alert">
            {formError}
          </p>
        )}
        <TextField
          label="Northeastern email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          required
        />
        <PasswordField
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          required
        />
        <div className="auth-links">
          <Link to={paths.resetPassword}>Forgot your password?</Link>
        </div>
        <Button type="submit" size="lg" loading={busy} fullWidth>
          Sign in
        </Button>
      </form>
      <p className="auth-divider">or</p>
      <Button variant="secondary" size="lg" to={paths.signup} fullWidth>
        Create an account
      </Button>
      <p className="auth-demo">
        Demo accounts: <strong>alex.chen@northeastern.edu</strong> (student) or{' '}
        <strong>maria.gonzalez@northeastern.edu</strong> (alum). Password: <strong>password</strong>
      </p>
    </AuthLayout>
  )
}
