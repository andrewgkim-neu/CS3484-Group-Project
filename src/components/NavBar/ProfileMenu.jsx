import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { paths } from '../../routes'
import Avatar from '../Avatar/Avatar'
import Icon from '../Icon/Icon'

/**
 * The Profile item at the bottom of the side nav (Diagram 3, "Profile Menu").
 * A disclosure button that opens View/Edit Profile, Settings, and Sign out.
 * (Settings joins the list once the Settings page exists.)
 *
 * Closes on Esc (focus returns to the button), on clicking outside, and after
 * navigating somewhere.
 */
export default function ProfileMenu({ user, onSignOut }) {
  const menuId = useId()
  const rootRef = useRef(null)
  const buttonRef = useRef(null)
  const location = useLocation()

  // Remember which page the menu was opened on: it's only open while you're
  // still on that page, so navigating anywhere closes it (no effect needed).
  const [openOn, setOpenOn] = useState(null)
  const open = openOn === location.pathname
  const setOpen = (value) => setOpenOn(value ? location.pathname : null)

  useEffect(() => {
    if (!open) return undefined
    const handlePointerDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpenOn(null)
    }
    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [open])

  const onProfilePage =
    location.pathname.startsWith(paths.myProfile) || location.pathname === paths.settings

  return (
    <div
      className="profile-menu"
      ref={rootRef}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false)
          buttonRef.current?.focus()
        }
      }}
    >
      {open && (
        <ul id={menuId} className="profile-menu__list">
          <li>
            <Link to={paths.myProfile} className="profile-menu__item">
              <Icon name="pencil" />
              View/Edit Profile
            </Link>
          </li>
          <li>
            <Link to={paths.settings} className="profile-menu__item">
              <Icon name="settings" />
              Settings
            </Link>
          </li>
          <li>
            <button type="button" className="profile-menu__item" onClick={onSignOut}>
              <Icon name="logout" />
              Sign out
            </button>
          </li>
        </ul>
      )}
      <button
        ref={buttonRef}
        type="button"
        className={`sidenav__item sidenav__profile ${onProfilePage ? 'active' : ''}`.trim()}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(!open)}
      >
        <Avatar user={user} size="sm" />
        <span className="sidenav__label">{user.firstName}</span>
        <span className="visually-hidden">, profile menu</span>
      </button>
    </div>
  )
}
