import { Avatar, Card, StatusBadge, Tag } from '../../../components'
import { ROLES } from '../../../constants'
import { fullName, userHeadline } from '../../../utils/format'

/**
 * Top of a profile: photo, name (the page's single <h1>), pronouns, headline,
 * location, and badges. `actions` go underneath (contact buttons, etc.).
 */
export default function ProfileHero({ user, actions, children }) {
  const isAlum = user.role === ROLES.ALUMNI
  return (
    <Card as="header" padding="lg" className="profile-hero">
      <Avatar user={user} size="lg" />
      <div className="profile-hero__body">
        <h1 className="profile-hero__name">
          {fullName(user)}
          {user.pronouns && <span className="profile-hero__pronouns"> ({user.pronouns})</span>}
        </h1>
        {userHeadline(user) && <p className="profile-hero__headline">{userHeadline(user)}</p>}
        {isAlum && user.location && <p className="text-sm text-muted">{user.location}</p>}
        <div className="profile-hero__tags">
          {isAlum && <StatusBadge status={user.networkingStatus} />}
          {user.major && <Tag variant="major">{user.major}</Tag>}
          {isAlum && user.secondMajor && <Tag variant="major">{user.secondMajor}</Tag>}
          {user.gradYear && <Tag tone="neutral">Class of {user.gradYear}</Tag>}
        </div>
        {children}
        {actions && <div className="profile-hero__actions">{actions}</div>}
      </div>
    </Card>
  )
}
