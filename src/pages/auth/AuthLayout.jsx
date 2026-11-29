import { useEffect, useRef } from 'react'
import { Icon } from '../../components'
import { APP_NAME } from '../../constants'
import './Auth.css'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

const HIGHLIGHTS = [
  { icon: 'search', text: 'Find alumni by major, company, or role' },
  { icon: 'chat', text: 'Ask for advice or a referral' },
  { icon: 'calendar', text: 'Meet over a coffee chat' },
]

/**
 * Split layout for the sign-in pages, like the prototype's "Welcome to AlumNU"
 * screen: a brand panel beside the form (stacked on phones).
 *
 * `title` is the page's <h1>. When `focusKey` changes (e.g. a new step), focus
 * moves to the heading so screen-reader and keyboard users start at the top.
 */
export default function AuthLayout({ title, subtitle, children, focusKey, wide = false }) {
  const headingRef = useRef(null)
  useDocumentTitle(title)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    headingRef.current?.focus()
  }, [focusKey])

  return (
    <div className={`auth ${wide ? 'auth--wide' : ''}`.trim()}>
      <section className="auth__brand" aria-label={`About ${APP_NAME}`}>
        <p className="auth__welcome">Welcome to</p>
        <p className="auth__wordmark" aria-hidden="true">
          {APP_NAME}
        </p>
        <p className="auth__tagline">
          Northeastern students and alumni, connected for co-op advice, referrals, and coffee chats.
        </p>
        <ul className="auth__highlights">
          {HIGHLIGHTS.map((h) => (
            <li key={h.text}>
              <Icon name={h.icon} size={18} />
              {h.text}
            </li>
          ))}
        </ul>
      </section>
      <div className="auth__panel">
        <h1 ref={headingRef} tabIndex={-1} className="auth__title">
          {title}
        </h1>
        {subtitle && <p className="auth__subtitle">{subtitle}</p>}
        {children}
      </div>
    </div>
  )
}
