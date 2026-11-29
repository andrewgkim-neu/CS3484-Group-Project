import { Link } from 'react-router'
import { getPosts, getSuggestedAlumni } from '../../api'
import { useSession } from '../../context/SessionContext'
import { useApi } from '../../hooks/useApi'
import { paths } from '../../routes'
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
 */
export default function StudentHomePage() {
  const { user } = useSession()
  const suggestions = useApi(() => getSuggestedAlumni(user.id, 6), [user.id], { live: true })
  const posts = useApi(() => getPosts(), [], { live: true })
  const openings = (posts.data ?? []).filter((p) => OPENING_TYPES.includes(p.type))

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
          renderItem={(alum) => <RecommendedCard alum={alum} />}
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
