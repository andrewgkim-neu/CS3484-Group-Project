import { Avatar, StatusBadge, Tag } from '../../../components'
import { ROLES } from '../../../constants'
import { fullName } from '../../../utils/format'

/**
 * Header of My Profile (Final Prototype, "Jordan Mitchell" / "Lok Ye Young"):
 * photo, name (the page's single <h1>), email, and a row of chips: class year,
 * major(s), current role, and networking status.
 */
export default function ProfileHero({ user, children }) {
  const isAlum = user.role === ROLES.ALUMNI
  return (
    <header className="profile-hero">
      <Avatar user={user} size="lg" />
      <div className="profile-hero__body">
        <h1 className="profile-hero__name">
          {fullName(user)}
          {user.pronouns && <span className="profile-hero__pronouns"> ({user.pronouns})</span>}
        </h1>
        <p className="profile-hero__email">{user.email}</p>
        <ul className="profile-hero__tags" aria-label="Profile highlights">
          {user.gradYear && (
            <li>
              <Tag tone="neutral">Class of {user.gradYear}</Tag>
            </li>
          )}
          {user.major && (
            <li>
              <Tag variant="major">{user.major}</Tag>
            </li>
          )}
          {isAlum && user.secondMajor && (
            <li>
              <Tag variant="major">{user.secondMajor}</Tag>
            </li>
          )}
          {isAlum && user.currentTitle && (
            <li>
              <Tag variant="company">
                {user.currentTitle} @ {user.currentCompany}
              </Tag>
            </li>
          )}
          {isAlum && user.networkingStatus && (
            <li>
              <StatusBadge status={user.networkingStatus} />
            </li>
          )}
        </ul>
        {children}
      </div>
    </header>
  )
}
