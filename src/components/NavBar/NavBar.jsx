import { Link, NavLink } from 'react-router'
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
 * links, and the Profile menu at the bottom. On phones it becomes a bottom
 * tab bar. Logged out (landing, login, sign-up): a simple top bar.
 */
function linksFor({ isStudent, isAlumni }) {
  const common = {
    home: { to: paths.home, label: 'Home', icon: 'home' },
    messages: { to: paths.chatList, label: 'Messages', icon: 'chat' },
    calendar: { to: paths.calendar, label: 'Calendar', icon: 'calendar' },
  }
  if (isStudent) {
    return [
      common.home,
      { to: paths.search, label: 'Find alumni', icon: 'search' },
      common.messages,
      common.calendar,
    ]
  }
  if (isAlumni) {
    return [
      common.home,
      { to: paths.newPost, label: 'New post', icon: 'plus' },
      common.messages,
      common.calendar,
    ]
  }
  return []
}

export default function NavBar() {
  const session = useSession()
  const { user, isLoggedIn, logout } = session
  const handleSignOut = () => logout({ redirectTo: paths.landing })

  if (user?.onboarded) {
    return (
      <aside className="sidenav">
        <nav className="sidenav__inner" aria-label="Main">
          <Link to={paths.home} className="sidenav__brand">
            <span className="navbar__logo" aria-hidden="true">
              A
            </span>
            <span className="sidenav__brand-name">{APP_NAME}</span>
          </Link>
          <ul className="sidenav__links">
            {linksFor(session).map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} className="sidenav__item">
                  <Icon name={link.icon} size={22} />
                  <span className="sidenav__label">{link.label}</span>
                </NavLink>
              </li>
            ))}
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
