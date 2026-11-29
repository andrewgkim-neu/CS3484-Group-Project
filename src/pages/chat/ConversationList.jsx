import { useId, useState } from 'react'
import { NavLink } from 'react-router'
import { getConversations } from '../../api'
import { Avatar, Button, EmptyState, ErrorMessage, Icon, Spinner } from '../../components'
import { MESSAGE_TYPES, ROLES } from '../../constants'
import { useSession } from '../../context/SessionContext'
import { useApi } from '../../hooks/useApi'
import { paths } from '../../routes'
import { formatDateTime, fullName, timeAgo } from '../../utils/format'

/** One-line summary of the last message for the list. */
function preview(message, viewerId) {
  if (!message) return 'No messages yet'
  const prefix = message.senderId === viewerId ? 'You: ' : ''
  if (message.type === MESSAGE_TYPES.REFERRAL_REQUEST) {
    return `${prefix}Referral request for ${message.referral.role}`
  }
  if (message.type === MESSAGE_TYPES.COFFEE_INVITE) {
    return `${prefix}Coffee chat invite for ${formatDateTime(message.invite.start)}`
  }
  return prefix + message.body
}

/**
 * Left pane of Messages (F-F1–F-F3): search, then conversations, most recent
 * first. The open conversation is highlighted and marked aria-current.
 * Empty conversations (opened but never written in) only show while open.
 */
export default function ConversationList({ selectedUserId }) {
  const { user } = useSession()
  const [query, setQuery] = useState('')
  const searchId = useId()
  const { data, loading, error, reload } = useApi(() => getConversations(user.id), [user.id], {
    live: true,
  })

  const conversations = (data ?? []).filter(
    (c) => c.lastMessage || c.otherUser?.id === selectedUserId,
  )
  const q = query.trim().toLowerCase()
  const shown = q
    ? conversations.filter((c) => fullName(c.otherUser).toLowerCase().includes(q))
    : conversations

  let body
  if (loading) body = <Spinner label="Loading conversations…" />
  else if (error) body = <ErrorMessage error={error} onRetry={reload} />
  else if (!conversations.length) {
    body = (
      <EmptyState
        title="No conversations yet"
        action={
          user.role === ROLES.STUDENT && (
            <Button to={paths.search} size="sm">
              <Icon name="search" size={16} />
              Find alumni
            </Button>
          )
        }
      >
        {user.role === ROLES.STUDENT
          ? 'Find an alum to message from Home or Search.'
          : 'When students message you, they’ll show up here.'}
      </EmptyState>
    )
  } else {
    body = (
      <>
        <p className="visually-hidden" role="status">
          {q ? `${shown.length} of ${conversations.length} conversations` : ''}
        </p>
        {shown.length === 0 ? (
          <p className="chat-list__none">No conversations match “{query.trim()}”.</p>
        ) : (
          <ul className="chat-list__items">
            {shown.map((c) => (
              <li key={c.id}>
                <NavLink to={paths.chat(c.otherUser.id)} className="convo-row">
                  <Avatar user={c.otherUser} size="md" />
                  <span className="convo-row__text">
                    <span className="convo-row__top">
                      <span className="convo-row__name">{fullName(c.otherUser)}</span>
                      {c.updatedAt && (
                        <time className="convo-row__time" dateTime={c.updatedAt}>
                          {timeAgo(c.updatedAt)}
                        </time>
                      )}
                    </span>
                    <span className="convo-row__preview">{preview(c.lastMessage, user.id)}</span>
                  </span>
                </NavLink>
              </li>
            ))}
          </ul>
        )}
      </>
    )
  }

  return (
    <div className="chat-list">
      <div className="chat-list__head">
        <h1 className="chat-list__title">Messages</h1>
        {conversations.length > 0 && (
          <div className="chat-search">
            <label htmlFor={searchId} className="visually-hidden">
              Search conversations
            </label>
            <Icon name="search" size={16} />
            <input
              id={searchId}
              type="search"
              className="chat-search__input"
              placeholder="Search conversations"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        )}
      </div>
      <nav className="chat-list__body" aria-label="Conversations">
        {body}
      </nav>
    </div>
  )
}
