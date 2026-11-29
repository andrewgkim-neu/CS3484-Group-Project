import { Avatar, Icon } from '../../../components'
import { formatTime } from '../../../utils/format'

/**
 * One text message, with the sender's avatar beside it. Mine sit on the
 * right in brand red, theirs on the left.
 * The sender is spoken to screen readers ("You:" / "Maria:") since the side
 * of the screen can't be seen.
 *
 * `status` is only set for messages still in the outbox:
 *   'sending' → "Sending…"
 *   'failed'  → "Failed to send" with Retry and Delete (F-F6)
 */
export default function MessageBubble({
  message,
  mine,
  sender,
  senderName,
  status,
  onRetry,
  onDelete,
}) {
  return (
    <li className={`msg ${mine ? 'msg--mine' : 'msg--theirs'} ${status ? `msg--${status}` : ''}`}>
      <Avatar user={sender} size="sm" />
      <div className="msg__body">
        <p className="msg__bubble">
          <span className="visually-hidden">{mine ? 'You' : senderName}: </span>
          {message.body}
        </p>
        <div className="msg__meta">
          {status === 'sending' && <span>Sending…</span>}
          {status === 'failed' && (
            <>
              <span className="msg__failed">
                <Icon name="alert" size={14} />
                Failed to send
              </span>
              <button type="button" className="msg__action" onClick={onRetry}>
                Retry
              </button>
              <button type="button" className="msg__action" onClick={onDelete}>
                Delete
              </button>
            </>
          )}
          {!status && <time dateTime={message.createdAt}>{formatTime(message.createdAt)}</time>}
        </div>
      </div>
    </li>
  )
}
