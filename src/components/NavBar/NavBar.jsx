import { Link, useLocation } from 'react-router'
import { APP_NAME } from '../../constants'
import { useSession } from '../../context/SessionContext'
import { paths } from '../../routes'
import Button from '../Button/Button'
import Icon from '../Icon/Icon'
import ProfileMenu from './ProfileMenu'
import './NavBar.css'

/**
 * Main navigation (Final Prototype + Diagram 3 "Side Nav Bar").
 *
 * Logged in and onboarded: a vertical side nav on the left with icon + label
 * links (Home, Messages, Calendar; alumni also get New post), and the Profile
 * menu at the bottom. Alumni search isn't a separate destination: it starts
 * from the Search box on Home, so Home stays highlighted on /search. On phones it becomes a bottom
 * tab bar. Logged out (landing, login, sign-up): a simple top bar.
 */
function linksFor({ isAlumni }) {
  const home = { to: paths.home, label: 'Home', icon: 'home', alsoActiveOn: [paths.search] }
  const messages = { to: paths.chatList, label: 'Messages', icon: 'chat' }
  const calendar = { to: paths.calendar, label: 'Calendar', icon: 'calendar' }
  return isAlumni
    ? [home, { to: paths.newPost, label: 'New post', icon: 'plus' }, messages, calendar]
    : [home, messages, calendar]
}

/** A link is current on its own page, its sub-pages, and any `alsoActiveOn` pages. */
function isActiveLink(link, pathname) {
  const matches = (path) => pathname === path || pathname.startsWith(`${path}/`)
  return matches(link.to) || (link.alsoActiveOn ?? []).some(matches)
}

export default function NavBar() {
  const session = useSession()
  const { user, isLoggedIn, logout } = session
  const { pathname } = useLocation()
  const handleSignOut = () => logout({ redirectTo: paths.landing })

  if (user?.onboarded) {
    const links = linksFor(session)
    return (
      <aside className="sidenav">
        <nav className="sidenav__inner" aria-label="Main">
          <Link to={paths.home} className="sidenav__brand">
            <span className="navbar__logo" aria-hidden="true">
              A
            </span>
            <span className="sidenav__brand-name">{APP_NAME}</span>
          </Link>
          <ul className="sidenav__links" style={{ '--link-count': links.length }}>
            {links.map((link) => {
              const active = isActiveLink(link, pathname)
              return (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className={`sidenav__item ${active ? 'active' : ''}`.trim()}
                    aria-current={active ? 'page' : undefined}
                  >
                    <Icon name={link.icon} size={22} />
                    <span className="sidenav__label">{link.label}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
          <ProfileMenu user={user} onSignOut={handleSignOut} />
        </nav>
      </aside>
    )
  }

  return (
    <header className="navbar">
      <nav className="navbar__inner container" aria-label="Main">
        <Link to={isLoggedIn ? paths.home : paths.landing} className="navbar__brand">
          <span className="navbar__logo" aria-hidden="true">
            A
          </span>
          {APP_NAME}
        </Link>
        <div className="navbar__account">
          {isLoggedIn ? (
            // Signed up but not verified/onboarded yet: only offer signing out.
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              Sign out
            </Button>
          ) : (
            <>
              <Button variant="ghost" size="sm" to={paths.login}>
                Log in
              </Button>
              <Button size="sm" to={paths.signup}>
                Sign up
              </Button>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}
