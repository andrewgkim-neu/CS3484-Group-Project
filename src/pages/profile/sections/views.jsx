// Read-only views for each profile section. Used on both your own profile
// (/me) and other people's (/profile/:userId). Every view gets `user` and
// `isOwn` (true on /me, where private details like email are shown).

import { StatusBadge, TagList } from '../../../components'
import { LINK_PLATFORMS, NETWORKING_STATUSES, ROLES } from '../../../constants'
import {
  formatMonthRange,
  isVisibleToStudents,
  majorsLabel,
  workHistoryKey,
} from '../profileFormat'
import { NETWORKING_DESCRIPTIONS } from './networking'

/** A definition list that skips empty rows. rows: [label, value][] */
function Details({ rows }) {
  const shown = rows.filter(([, value]) => value)
  if (!shown.length) return null
  return (
    <dl className="profile-details">
      {shown.map(([label, value]) => (
        <div key={label} className="profile-details__row">
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function Muted({ children }) {
  return <p className="text-muted">{children}</p>
}

export function PersonalInfoView({ user, isOwn }) {
  // On other people's profiles the header already shows pronouns and location,
  // so "About" is just the bio. On /me, show every field you can edit here.
  return (
    <div className="stack-sm">
      {user.bio ? <p className="profile-bio">{user.bio}</p> : <Muted>No bio yet.</Muted>}
      {isOwn && (
        <Details
          rows={[
            ['Name', `${user.firstName} ${user.lastName}`],
            ['Pronouns', user.pronouns],
            ['Location', user.location],
            ['Email', user.email],
          ]}
        />
      )}
    </div>
  )
}

export function EducationView({ user }) {
  const isAlum = user.role === ROLES.ALUMNI
  return (
    <Details
      rows={[
        ['Degree', user.degree],
        [isAlum && user.secondMajor ? 'Majors' : 'Major', majorsLabel(user)],
        ['Minor', !isAlum && user.minor],
        ['Class of', user.gradYear],
      ]}
    />
  )
}

export function CurrentRoleView({ user }) {
  return (
    <Details
      rows={[
        ['Job title', user.currentTitle],
        ['Company', user.currentCompany],
      ]}
    />
  )
}

export function WorkHistoryView({ user }) {
  const entries = user[workHistoryKey(user.role)] ?? []
  if (!entries.length) return <Muted>No positions added yet.</Muted>
  return (
    <ol className="work-history">
      {entries.map((job, i) => (
        <li key={`${job.company}-${job.title}-${i}`} className="work-history__item">
          <p className="work-history__title">
            {job.title} <span className="text-muted">at</span> {job.company}
          </p>
          {formatMonthRange(job.startDate, job.endDate) && (
            <p className="text-sm text-muted">{formatMonthRange(job.startDate, job.endDate)}</p>
          )}
          {job.description && <p className="text-sm">{job.description}</p>}
        </li>
      ))}
    </ol>
  )
}

export function CareerGoalsView({ user }) {
  const companies = user.targetCompanies ?? []
  const roles = user.targetRoles ?? []
  if (!companies.length && !roles.length) return <Muted>No career goals added yet.</Muted>
  return (
    <div className="stack-sm">
      {companies.length > 0 && (
        <div className="stack-sm">
          <h3 className="profile-subheading">Target companies</h3>
          <TagList items={companies} variant="company" label="Target companies" />
        </div>
      )}
      {roles.length > 0 && (
        <div className="stack-sm">
          <h3 className="profile-subheading">Target roles</h3>
          <TagList items={roles} label="Target roles" />
        </div>
      )}
    </div>
  )
}

export function SkillsView({ user }) {
  if (!user.skills?.length) return <Muted>No skills added yet.</Muted>
  return <TagList items={user.skills} variant="skill" label="Skills" />
}

export function NetworkingView({ user, isOwn }) {
  const status = NETWORKING_STATUSES.find((s) => s.value === user.networkingStatus)
  return (
    <div className="stack-sm">
      {status ? (
        <div className="stack-sm">
          {!isOwn && <p className="text-sm text-muted">I’m open to:</p>}
          <div className="row">
            <StatusBadge status={status.value} />
            <span className="text-sm text-muted">{NETWORKING_DESCRIPTIONS[status.value]}</span>
          </div>
        </div>
      ) : (
        <Muted>No networking status set.</Muted>
      )}
      {/* Who can see the profile is a private setting, only shown on /me. */}
      {isOwn && (
        <p className="text-sm">
          {isVisibleToStudents(user)
            ? 'Students can view your profile.'
            : 'Your profile is hidden from students.'}
        </p>
      )}
    </div>
  )
}

const linkLabel = (key) => LINK_PLATFORMS.find((p) => p.value === key)?.label ?? key

export function LinksView({ user }) {
  const links = Object.entries(user.links ?? {}).filter(([, href]) => href)
  const resume = user.role === ROLES.STUDENT ? user.resume : null
  if (!links.length && !resume) return <Muted>No links added yet.</Muted>
  return (
    <ul className="profile-links">
      {resume && (
        <li>
          <span className="profile-links__label">Resume</span> {resume.fileName}
        </li>
      )}
      {links.map(([key, href]) => (
        <li key={key}>
          <span className="profile-links__label">{linkLabel(key)}</span>{' '}
          <a href={href} target="_blank" rel="noreferrer">
            {href.replace(/^https?:\/\/(www\.)?/, '')}
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        </li>
      ))}
    </ul>
  )
}
