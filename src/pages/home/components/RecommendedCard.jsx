import { Link } from 'react-router'
import { Avatar, Card, Icon } from '../../../components'
import { paths } from '../../../routes'
import { fullName } from '../../../utils/format'

/**
 * One alum in "Recommended Connections" (Final Prototype card):
 * name, title @ company, class year, why they were suggested, and Message.
 * The name opens their profile (F-C4), and its link is stretched over the
 * whole card so clicking anywhere on it does too; Message opens the chat.
 */
export default function RecommendedCard({ alum }) {
  return (
    <Card as="article" className="home-card home-card--clickable">
      <div className="home-card__person">
        <Avatar user={alum} size="sm" />
        <h3 className="home-card__name">
          <Link to={paths.profile(alum.id)}>{fullName(alum)}</Link>
        </h3>
      </div>
      <p className="home-card__line">
        {alum.currentTitle} @ {alum.currentCompany}
      </p>
      <p className="home-card__muted">Class of ’{String(alum.gradYear).slice(-2)}</p>
      {alum.matchReasons?.length > 0 && (
        <p className="home-card__reason">{alum.matchReasons.join(' · ')}</p>
      )}
      <Link
        to={paths.chat(alum.id)}
        className="home-card__action"
        aria-label={`Message ${fullName(alum)}`}
      >
        <Icon name="chat" />
        Message
      </Link>
    </Card>
  )
}
