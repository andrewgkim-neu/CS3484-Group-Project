import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { deletePost, getPost } from '../../api'
import {
  Avatar,
  Breadcrumbs,
  Button,
  crumbFrom,
  HOME_CRUMB,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorMessage,
  Icon,
  Spinner,
  StatusBadge,
  Tag,
  TagList,
} from '../../components'
import { POST_TYPES } from '../../constants'
import { useSession } from '../../context/SessionContext'
import { useApi } from '../../hooks/useApi'
import { paths } from '../../routes'
import { daysUntil, formatPlainDate, fullName, timeAgo } from '../../utils/format'
import './Post.css'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

/** "Apply by Dec 15 · 17 days left", or a closed notice once the date passes. */
function Deadline({ applyBy }) {
  const days = daysUntil(applyBy)
  const when = formatPlainDate(applyBy, { year: true })
  if (days < 0) {
    return <p className="post-deadline post-deadline--closed">Applications closed {when}</p>
  }
  const left = days === 0 ? 'last day' : `${days} day${days === 1 ? '' : 's'} left`
  return (
    <p className={`post-deadline ${days <= 7 ? 'post-deadline--soon' : ''}`.trim()}>
      <Icon name="clock" />
      Apply by <time dateTime={applyBy}>{when}</time> · {left}
    </p>
  )
}

/**
 * /posts/:postId: one alumni post (an Open Referrals card opens this).
 * The full opening, then who posted it, with Message to start a chat about it.
 * The author can delete their own post (with confirmation).
 */
export default function PostPage() {
  const { postId } = useParams()
  const { user } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const { data: post, loading, error, reload } = useApi(() => getPost(postId), [postId])
  useDocumentTitle(post?.title ?? 'Post')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (loading) return <Spinner label="Loading post…" />
  if (error?.status === 404) {
    return (
      <EmptyState
        headingLevel={1}
        title="We couldn’t find that post"
        action={<Button to={paths.home}>Go home</Button>}
      >
        It may have been removed by the alum who posted it.
      </EmptyState>
    )
  }
  if (error) return <ErrorMessage error={error} onRetry={reload} />

  const author = post.author
  // Links to the author's profile carry this post as the crumb to return to.
  const fromHere = { from: { label: post.title, to: paths.post(post.id) } }
  const isMine = author?.id === user.id
  const typeLabel = POST_TYPES.find((t) => t.value === post.type)?.label ?? post.type

  const handleDelete = async () => {
    setDeleting(true)
    await deletePost(post.id)
    navigate(paths.home, { replace: true })
  }

  return (
    <div className="post-page">
      {/* Home › who posted it › this post (e.g. Home › Maria Gonzalez › Referrals at Google) */}
      <Breadcrumbs
        items={[
          crumbFrom(location, HOME_CRUMB),
          post.author && {
            label: fullName(post.author),
            to: paths.profile(post.author.id),
          },
          { label: post.title },
        ]}
      />
      <div className="post-layout">
        <Card as="article" className="post-main" aria-labelledby="post-title">
          <div className="post-main__tags">
            <Tag tone={post.type === 'hiring' ? 'info' : 'success'}>{typeLabel}</Tag>
            <span className="post-main__posted">Posted {timeAgo(post.createdAt)}</span>
          </div>
          <h1 id="post-title" className="post-main__title">
            {post.title}
          </h1>
          {post.company && (
            <p className="post-main__company">
              <Icon name="briefcase" />
              {post.company}
            </p>
          )}
          {post.applyBy && <Deadline applyBy={post.applyBy} />}
          <p className="post-main__body">{post.body}</p>
          {post.tags?.length > 0 && <TagList items={post.tags} label="Topics" />}
        </Card>

        {author && (
          <Card as="aside" className="post-author" aria-label="Posted by">
            <h2 className="post-author__label">Posted by</h2>
            <div className="post-author__person">
              <Avatar user={author} size="md" />
              <div>
                <p className="post-author__name">
                  <Link to={paths.profile(author.id)} state={fromHere}>
                    {fullName(author)}
                  </Link>
                </p>
                <p className="post-author__role">
                  {author.currentTitle} @ {author.currentCompany}
                </p>
              </div>
            </div>
            <StatusBadge status={author.networkingStatus} />

            {isMine ? (
              <div className="post-author__actions">
                <p className="post-author__hint">This is your post.</p>
                <Button variant="secondary" onClick={() => setConfirmingDelete(true)}>
                  Delete post
                </Button>
              </div>
            ) : (
              <div className="post-author__actions">
                <Button
                  to={paths.chat(author.id)}
                  state={{ aboutPost: { id: post.id, title: post.title, company: post.company } }}
                  aria-describedby="post-message-hint"
                  className="post-author__message"
                >
                  <Icon name="chat" />
                  Message {author.firstName}
                </Button>
                <p id="post-message-hint" className="post-author__hint">
                  Ask about this opening or request a referral
                </p>
                <Link
                  to={paths.profile(author.id)}
                  state={fromHere}
                  className="post-author__profile"
                >
                  View full profile
                </Link>
              </div>
            )}
          </Card>
        )}
      </div>

      <ConfirmDialog
        open={confirmingDelete}
        title="Delete this post?"
        confirmLabel="Delete post"
        cancelLabel="Keep post"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmingDelete(false)}
      >
        Students will no longer see it in Open Referrals.
      </ConfirmDialog>
    </div>
  )
}
