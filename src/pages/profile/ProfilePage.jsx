import { Navigate, useLocation, useParams } from 'react-router'
import { getUser } from '../../api'
import {
  Breadcrumbs,
  Button,
  Card,
  crumbFrom,
  EmptyState,
  ErrorMessage,
  HOME_CRUMB,
  Spinner,
} from '../../components'
import { ROLES } from '../../constants'
import { useSession } from '../../context/SessionContext'
import { useApi } from '../../hooks/useApi'
import { paths } from '../../routes'
import { fullName } from '../../utils/format'
import ContactActions from './components/ContactActions'
import ProfileSection from './components/ProfileSection'
import ProfileSidebar from './components/ProfileSidebar'
import { isVisibleToStudents } from './profileFormat'
import { sectionsFor, sectionTitle } from './sections'
import './Profile.css'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

/**
 * /profile/:userId: someone else's profile.
 *
 *   F-E1 student viewing an alum: details + Send Message (no Schedule button)
 *   F-E2 Send Message → /chat/:userId (handoff to Christina's chat page)
 *   F-E3 alum viewing a student: Send Message + Schedule Coffee Chat → /schedule/:userId
 *   F-E4 alum hid their profile from students → "private" message
 *   F-E5 unknown id → "We couldn't find that profile"
 *
 * Opening your own id redirects to /me, unless it's the preview link from /me.
 */
export default function ProfilePage() {
  const { userId } = useParams()
  const { user: viewer } = useSession()
  const location = useLocation()
  const isPreview = userId === viewer.id && Boolean(location.state?.preview)

  const {
    data: profile,
    loading,
    error,
    reload,
  } = useApi(() => getUser(userId), [userId], { live: true })
  useDocumentTitle(profile ? fullName(profile) : 'Profile')

  if (userId === viewer.id && !isPreview) return <Navigate to={paths.myProfile} replace />

  // The trail back: Home › (where you came from, e.g. search results with
  // their filters, F-D8) › this person. The preview from /me goes back there.
  const crumbs = (name) => (
    <Breadcrumbs
      items={
        isPreview
          ? [{ label: 'My Profile', to: paths.myProfile }, { label: 'How others see you' }]
          : [HOME_CRUMB, crumbFrom(location, null), { label: name }]
      }
    />
  )
  // For a missing profile, students are offered Search (F-E5); alumni can't
  // use Search, so they get Home.
  const fallback =
    viewer.role === ROLES.STUDENT
      ? { to: paths.search, label: 'Search alumni' }
      : { to: paths.home, label: 'Go home' }

  if (loading) return <Spinner label="Loading profile…" />

  const notFound = error?.status === 404 || (profile && !profile.onboarded)
  if (notFound) {
    return (
      <EmptyState
        headingLevel={1}
        title="We couldn’t find that profile"
        action={<Button to={fallback.to}>{fallback.label}</Button>}
      >
        The link may be wrong, or the account may no longer exist.
      </EmptyState>
    )
  }
  if (error) return <ErrorMessage error={error} onRetry={reload} />

  const hiddenFromViewer =
    viewer.role === ROLES.STUDENT && profile.role === ROLES.ALUMNI && !isVisibleToStudents(profile)
  if (hiddenFromViewer) {
    return (
      <div className="stack">
        {crumbs(fullName(profile))}
        <EmptyState
          headingLevel={1}
          title="This alum has made their profile private"
          action={<Button to={paths.search}>Find other alumni</Button>}
        >
          You can still connect with other alumni in your field.
        </EmptyState>
      </div>
    )
  }

  // Final Prototype layout: summary sidebar on the left, one panel of
  // sections on the right (stacked on narrow screens).
  return (
    <div className="profile-page">
      {crumbs(fullName(profile))}
      {isPreview && (
        <p className="profile-preview-banner" role="status">
          Preview: this is how other people see your profile.
        </p>
      )}
      <div className="profile-layout">
        <ProfileSidebar
          user={profile}
          actions={isPreview ? null : <ContactActions viewer={viewer} profile={profile} />}
        />
        <Card padding="none" className="profile-panel">
          {sectionsFor(profile, { publicOnly: true }).map((section) => (
            <ProfileSection
              key={section.id}
              variant="flat"
              icon={section.icon}
              title={sectionTitle(section, profile, { publicView: true })}
            >
              <section.View user={profile} isOwn={false} />
            </ProfileSection>
          ))}
        </Card>
      </div>
    </div>
  )
}
