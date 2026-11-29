import { Link } from 'react-router'
import { Card, Icon } from '../../../components'
import { paths } from '../../../routes'

/** "2026-12-15" → "Dec 15" (a date with no time, so no time-zone shift). */
function formatApplyBy(yyyyMmDd) {
  const [y, m, d] = yyyyMmDd.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

/**
 * One post in "Open Referrals" (Final Prototype card): the opening, the
 * company, "Message <alum>", and the apply-by date if there is one (F-C3).
 * Message opens a chat with the alum who posted it (F-C4). That link is
 * stretched over the whole card, so clicking anywhere on the card opens the
 * chat too (one link for keyboards and screen readers).
 */
export default function ReferralCard({ post }) {
  const author = post.author
  return (
    <Card as="article" className={`home-card ${author ? 'home-card--post-link' : ''}`.trim()}>
      <h3 className="home-card__title">{post.title}</h3>
      <p className="home-card__line">{post.company}</p>
      <p className="home-card__body">{post.body}</p>
      <div className="home-card__footer">
        {author && (
          <Link to={paths.chat(author.id)} className="home-card__action">
            <Icon name="chat" />
            Message {author.firstName}
          </Link>
        )}
        {post.applyBy && (
          <p className="home-card__deadline">
            Apply by <time dateTime={post.applyBy}>{formatApplyBy(post.applyBy)}</time>
          </p>
        )}
      </div>
    </Card>
  )
}
