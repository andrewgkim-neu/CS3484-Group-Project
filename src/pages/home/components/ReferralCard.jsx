import { Link } from 'react-router'
import { Card, Icon } from '../../../components'
import { paths } from '../../../routes'
import { formatPlainDate } from '../../../utils/format'

/**
 * One post in "Open Referrals" (Final Prototype card): the opening, the
 * company, "Message <alum>", and the apply-by date if there is one (F-C3).
 * Clicking anywhere on the card opens the post's page (/posts/:id) with the
 * full details and the alum who posted it: the title link is stretched over
 * the card. "Message <alum>" stays as a shortcut to the chat (F-C4).
 */
export default function ReferralCard({ post }) {
  const author = post.author
  return (
    <Card as="article" className="home-card home-card--post-link">
      <h3 className="home-card__title">
        <Link to={paths.post(post.id)}>{post.title}</Link>
      </h3>
      <p className="home-card__line">{post.company}</p>
      <p className="home-card__body">{post.body}</p>
      <div className="home-card__footer">
        {author && (
          <Link
            to={paths.chat(author.id)}
            state={{ aboutPost: { id: post.id, title: post.title, company: post.company } }}
            className="home-card__action"
          >
            <Icon name="chat" />
            Message {author.firstName}
          </Link>
        )}
        {post.applyBy && (
          <p className="home-card__deadline">
            Apply by <time dateTime={post.applyBy}>{formatPlainDate(post.applyBy)}</time>
          </p>
        )}
      </div>
    </Card>
  )
}
