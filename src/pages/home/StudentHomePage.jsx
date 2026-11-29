import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { dismissSuggestion, getPosts, getSuggestedAlumni, restoreSuggestion } from '../../api'
import { useSession } from '../../context/SessionContext'
import { useApi } from '../../hooks/useApi'
import { paths } from '../../routes'
import { fullName } from '../../utils/format'
import HomeSearchBar from '../search/HomeSearchBar'
import CardRow from './components/CardRow'
import HomeHeader from './components/HomeHeader'
import Loadable from './components/Loadable'
import RecommendedCard from './components/RecommendedCard'
import ReferralCard from './components/ReferralCard'
import './Home.css'

/** Post types that are openings a student can act on. */
const OPENING_TYPES = ['referral', 'hiring']

/**
 * Student Home (Final Prototype): Search at the top, then Recommended
 * Connections and Open Referrals, each a row of cards with › arrows.
 *
 *   F-C1 up to 6 suggested alumni, each saying why
 *   F-C2 › shows the next set
 *   F-C3 openings newest first, with company and apply-by date
 *   F-C4 names open profiles; Message opens the chat
 *   F-C5 the Search box opens /search?q=…
 *
 * Suggestions can be dismissed (× "Not interested"); the next best alum takes
 * the spot, and an Undo message appears (lectures 9 and 12: let people correct
 * the system's suggestions at no cost).
 */
export default function StudentHomePage() {
  const { user } = useSession()
  const suggestions = useApi(() => getSuggestedAlumni(user.id, 6), [user.id], { live: true })
  const posts = useApi(() => getPosts(), [], { live: true })
  const openings = (posts.data ?? []).filter((p) => OPENING_TYPES.includes(p.type))
  // Only "open to help" top-ups, no real matches: nudge them to fill in their profile.
  const noRealMatches =
    suggestions.data?.length > 0 && !suggestions.data.some((alum) => alum.matched)

  // The most recently dismissed alum, for the Undo message.
  const [dismissed, setDismissed] = useState(null)
  const undoRef = useRef(null)
  const handleDismiss = async (alum) => {
    await dismissSuggestion(user.id, alum.id)
    setDismissed(alum)
  }
  const handleUndo = async () => {
    const alum = dismissed
    setDismissed(null)
    await restoreSuggestion(user.id, alum.id)
  }
  // The card that had focus is gone, so move focus to Undo instead of losing it.
  useEffect(() => {
    if (dismissed) undoRef.current?.focus()
  }, [dismissed])

  return (
    <div className="home">
      <HomeHeader
        title={`Welcome back, ${user.firstName}`}
        subtitle="Find alumni in your field and reach out for advice or referrals."
      />

      <HomeSearchBar />

      <Loadable
        loading={suggestions.loading}
        error={suggestions.error}
        onRetry={suggestions.reload}
        label="Loading recommendations…"
      >
        <CardRow
          title="Recommended Connections"
          items={suggestions.data ?? []}
          getKey={(alum) => alum.id}
          renderItem={(alum) => <RecommendedCard alum={alum} onDismiss={handleDismiss} />}
          notice={
            (dismissed || noRealMatches) && (
              <>
                {noRealMatches && (
                  <p className="home-hint">
                    These alumni are open to helping students. Add your major, target companies, and
                    roles to <Link to={paths.myProfile}>your profile</Link> for more personal
                    suggestions.
                  </p>
                )}
                {dismissed && (
                  <div className="home-notice" role="status">
                    <span>
                      You won’t see <strong>{fullName(dismissed)}</strong> in your suggestions.
                    </span>
                    <button
                      ref={undoRef}
                      type="button"
                      className="home-notice__undo"
                      onClick={handleUndo}
                    >
                      Undo
                    </button>
                  </div>
                )}
              </>
            )
          }
          action={
            <Link to={paths.search} className="card-row__see-all">
              See all alumni
            </Link>
          }
          empty={
            <p className="home-empty">
              No suggestions yet. Add your target companies and roles to{' '}
              <Link to={paths.myProfile}>your profile</Link> and we’ll suggest alumni to meet.
            </p>
          }
        />
      </Loadable>

      <Loadable
        loading={posts.loading}
        error={posts.error}
        onRetry={posts.reload}
        label="Loading open referrals…"
      >
        <CardRow
          title="Open Referrals"
          items={openings}
          getKey={(post) => post.id}
          renderItem={(post) => <ReferralCard post={post} />}
          empty={<p className="home-empty">No open referrals right now. Check back soon.</p>}
        />
      </Loadable>
    </div>
  )
}
