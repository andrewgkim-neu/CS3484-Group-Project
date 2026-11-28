import { Avatar, Card } from '../../../components'
import { ROLES } from '../../../constants'
import { fullName } from '../../../utils/format'
import { Icon } from './icons'

/**
 * Left column of someone else's profile (Final Prototype, "John Doe" card):
 * name, large photo, current role, location, then the contact buttons.
 * The name is the page's single <h1>.
 */
export default function ProfileSidebar({ user, actions }) {
  const isAlum = user.role === ROLES.ALUMNI
  return (
    <Card as="aside" padding="lg" className="profile-sidebar" aria-label="Profile summary">
      <h1 className="profile-sidebar__name">{fullName(user)}</h1>
      {user.pronouns && <p className="profile-sidebar__pronouns">{user.pronouns}</p>}
      <Avatar user={user} size="lg" />

      <div className="profile-sidebar__role">
        {isAlum ? (
          <>
            <p className="profile-sidebar__company">{user.currentCompany}</p>
            <p className="text-sm text-muted">{user.currentTitle}</p>
          </>
        ) : (
          <>
            <p className="profile-sidebar__company">Northeastern Student</p>
            <p className="text-sm text-muted">Class of {user.gradYear}</p>
          </>
        )}
      </div>

      {user.location && (
        <p className="profile-sidebar__meta">
          <Icon name="pin" />
          {user.location}
        </p>
      )}

      {actions && <div className="profile-sidebar__actions">{actions}</div>}
    </Card>
  )
}
