import { Fragment, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { getOrCreateConversation, sendMessage } from '../../api'
import { Avatar, Button, EmptyState, ErrorMessage, Icon, Spinner } from '../../components'
import { MESSAGE_TYPES, ROLES } from '../../constants'
import { useSession } from '../../context/SessionContext'
import { useApi } from '../../hooks/useApi'
import { paths } from '../../routes'
import { formatDayHeading, fullName, isSameDay, userHeadline } from '../../utils/format'
import CoffeeInviteCard from './components/CoffeeInviteCard'
import Composer from './components/Composer'
import MessageBubble from './components/MessageBubble'
import ReferralRequestCard from './components/ReferralRequestCard'
import ReferralRequestDialog from './components/ReferralRequestDialog'

let localIds = 0

/**
 * Right pane of Messages: the conversation with :userId (F-F4–F-F9, F-G3/4).
 * Messages run oldest to newest with day dividers and open scrolled to the
 * newest. Sending is optimistic: the message shows right away, then either
 * settles or shows "Failed to send" with Retry / Delete.
 */
export default function ChatThread({ userId }) {
  const { user } = useSession()
  const location = useLocation()
  const aboutPost = location.state?.aboutPost
  const {
    data: convo,
    loading,
    error,
    reload,
    setData,
  } = useApi(() => getOrCreateConversation(user.id, userId), [user.id, userId], { live: true })
  const [outbox, setOutbox] = useState([])
  const [askingReferral, setAskingReferral] = useState(false)
  const [notice, setNotice] = useState(location.state?.notice ?? '')
  const [showAbout, setShowAbout] = useState(Boolean(aboutPost))
  const logRef = useRef(null)
  const composerRef = useRef(null)

  const messages = convo?.messages ?? []
  const count = messages.length + outbox.length
  // Keep the newest message in view (F-F4).
  useLayoutEffect(() => {
    const el = logRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [count, loading])

  if (loading) return <Spinner label="Loading conversation…" />
  if (error?.status === 404) {
    return (
      <EmptyState
        title="We couldn’t find that person"
        action={<Button to={paths.chatList}>Back to Messages</Button>}
      >
        Their account may have been deleted.
      </EmptyState>
    )
  }
  if (error) return <ErrorMessage error={error} onRetry={reload} />

  const other = convo.otherUser
  const name = fullName(other)
  const viewerIsStudent = user.role === ROLES.STUDENT
  const canAskReferral = viewerIsStudent && other.role === ROLES.ALUMNI
  const canInvite = user.role === ROLES.ALUMNI && other.role === ROLES.STUDENT

  const deliver = async (item) => {
    setOutbox((box) =>
      box.map((m) => (m.localId === item.localId ? { ...m, status: 'sending' } : m)),
    )
    try {
      const sent = await sendMessage({
        conversationId: convo.id,
        senderId: user.id,
        body: item.body,
      })
      setData((c) =>
        c.messages.some((m) => m.id === sent.id) ? c : { ...c, messages: [...c.messages, sent] },
      )
      setOutbox((box) => box.filter((m) => m.localId !== item.localId))
    } catch {
      setOutbox((box) =>
        box.map((m) => (m.localId === item.localId ? { ...m, status: 'failed' } : m)),
      )
    }
  }
  const handleSend = (body) => {
    const item = {
      localId: `local-${++localIds}`,
      body,
      senderId: user.id,
      createdAt: new Date().toISOString(),
      status: 'sending',
    }
    setOutbox((box) => [...box, item])
    deliver(item)
  }

  const renderMessage = (m) => {
    const mine = m.senderId === user.id
    if (m.type === MESSAGE_TYPES.TEXT) {
      return (
        <MessageBubble
          key={m.id}
          message={m}
          mine={mine}
          sender={mine ? user : other}
          senderName={other.firstName}
        />
      )
    }
    const Card = m.type === MESSAGE_TYPES.REFERRAL_REQUEST ? ReferralRequestCard : CoffeeInviteCard
    return (
      <li key={m.id} className={`msg msg--card ${mine ? 'msg--mine' : 'msg--theirs'}`}>
        <Avatar user={mine ? user : other} size="sm" />
        <div className="msg__body">
          <span className="visually-hidden">{mine ? 'You sent' : `${other.firstName} sent`}:</span>
          <Card message={m} conversationId={convo.id} viewer={user} otherUser={other} />
        </div>
      </li>
    )
  }

  return (
    <div className="chat-thread">
      <header className="chat-thread__header">
        <Link to={paths.chatList} className="chat-thread__back">
          <Icon name="chevronLeft" size={18} />
          <span className="visually-hidden">All messages</span>
        </Link>
        <Avatar user={other} size="md" />
        <div className="chat-thread__who">
          <h2 className="chat-thread__name">
            <Link
              to={paths.profile(other.id)}
              state={{ from: { label: 'Messages', to: paths.chat(other.id) } }}
              aria-label={`${name}, view profile`}
            >
              {name}
            </Link>
          </h2>
          <p className="chat-thread__headline">{userHeadline(other)}</p>
        </div>
      </header>

      <div
        ref={logRef}
        className="chat-thread__log"
        role="log"
        aria-label={`Messages with ${name}`}
        tabIndex={0}
      >
        {count === 0 ? (
          <div className="chat-thread__empty">
            <Avatar user={other} size="lg" />
            <p className="chat-thread__empty-title">
              Start your conversation with {other.firstName}
            </p>
            <p className="text-muted text-sm">
              {viewerIsStudent
                ? 'Introduce yourself and say what you’d like advice on.'
                : 'Say hello, or invite them to a coffee chat.'}
            </p>
          </div>
        ) : (
          <ol className="chat-thread__messages">
            {messages.map((m, i) => (
              <Fragment key={m.id}>
                {(i === 0 || !isSameDay(messages[i - 1].createdAt, m.createdAt)) && (
                  <li className="chat-day">
                    <time dateTime={m.createdAt}>{formatDayHeading(m.createdAt)}</time>
                  </li>
                )}
                {renderMessage(m)}
              </Fragment>
            ))}
            {outbox.map((m) => (
              <MessageBubble
                key={m.localId}
                message={m}
                mine
                sender={user}
                status={m.status}
                onRetry={() => deliver(m)}
                onDelete={() => {
                  setOutbox((box) => box.filter((x) => x.localId !== m.localId))
                  composerRef.current?.focus()
                }}
              />
            ))}
          </ol>
        )}
      </div>

      <div className="chat-thread__footer">
        {showAbout && aboutPost && (
          <div className="chat-about">
            <Icon name="briefcase" size={16} />
            <p className="chat-about__text">
              About: <strong>{aboutPost.title}</strong>
              {aboutPost.company && ` at ${aboutPost.company}`}
            </p>
            <button
              type="button"
              className="chat-about__close"
              aria-label="Dismiss post reminder"
              onClick={() => setShowAbout(false)}
            >
              <Icon name="close" size={14} />
            </button>
          </div>
        )}
        {notice && (
          <p className="chat-notice" role="status">
            <Icon name="check" size={16} />
            {notice}
          </p>
        )}
        {(canAskReferral || canInvite) && (
          <div className="chat-tools">
            {canAskReferral && (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setAskingReferral(true)}
                  aria-describedby="chat-tool-hint"
                >
                  <Icon name="briefcase" size={16} />
                  Ask for a referral
                </Button>
                <p id="chat-tool-hint" className="chat-tools__hint">
                  Sends {other.firstName} a request card to accept or decline
                </p>
              </>
            )}
            {canInvite && (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  to={paths.schedule(other.id)}
                  state={{ from: { label: 'Messages', to: paths.chat(other.id) } }}
                  aria-describedby="chat-tool-hint"
                >
                  <Icon name="calendar" size={16} />
                  Schedule coffee chat
                </Button>
                <p id="chat-tool-hint" className="chat-tools__hint">
                  Pick a time; {other.firstName} can accept or decline
                </p>
              </>
            )}
          </div>
        )}
        <Composer ref={composerRef} onSend={handleSend} recipientName={other.firstName} />
      </div>

      {canAskReferral && (
        <ReferralRequestDialog
          open={askingReferral}
          onClose={() => setAskingReferral(false)}
          onSent={() => {
            setAskingReferral(false)
            setShowAbout(false)
            setNotice(`Referral request sent to ${other.firstName}.`)
          }}
          conversationId={convo.id}
          student={user}
          alum={other}
          aboutPost={aboutPost}
        />
      )}
    </div>
  )
}
