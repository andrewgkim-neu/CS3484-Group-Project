import { useEffect, useRef, useState } from 'react'
import { cancelMeeting } from '../../../api'
import { Avatar, Button, Dialog, Icon } from '../../../components'
import { paths } from '../../../routes'
import { formatDuration, formatTimeRange, fullName } from '../../../utils/format'

/**
 * Coffee chat details (F-H2): when, who, what about, and the meeting link,
 * with Message and Cancel chat. Cancelling is a second step inside the same
 * dialog ("Cancel this coffee chat?" → Cancel chat / Keep, F-H3, IR7), so
 * focus never gets lost between two stacked dialogs.
 */
export default function MeetingDialog({ meeting, viewer, onClose, onCancelled }) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const keepRef = useRef(null)

  useEffect(() => {
    if (confirming) keepRef.current?.focus()
  }, [confirming])

  if (!meeting) return null
  const other = viewer.id === meeting.alumniId ? meeting.student : meeting.alumni
  const minutes = Math.round((new Date(meeting.end) - new Date(meeting.start)) / 60_000)
  const isPast = new Date(meeting.end) < new Date()

  const handleCancel = async () => {
    setBusy(true)
    setError('')
    try {
      await cancelMeeting(meeting.id, viewer.id)
      onCancelled(meeting)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  if (confirming) {
    return (
      <Dialog
        open
        size="sm"
        title="Cancel this coffee chat?"
        description={`It will be removed from both calendars, and ${other.firstName} will get a message in your chat.`}
        onClose={() => setConfirming(false)}
        hideClose
        footer={
          <>
            <Button ref={keepRef} variant="secondary" onClick={() => setConfirming(false)}>
              Keep
            </Button>
            <Button variant="danger" loading={busy} onClick={handleCancel}>
              Cancel chat
            </Button>
          </>
        }
      >
        {error && (
          <p className="field__error" role="alert">
            {error}
          </p>
        )}
      </Dialog>
    )
  }

  return (
    <Dialog
      open
      title={`Coffee chat with ${fullName(other)}`}
      onClose={onClose}
      footer={
        <>
          {!isPast && (
            <Button
              variant="ghost"
              className="meeting-dialog__cancel"
              onClick={() => setConfirming(true)}
            >
              Cancel chat
            </Button>
          )}
          <Button variant="secondary" to={paths.chat(other.id)}>
            <Icon name="chat" size={16} />
            Message {other.firstName}
          </Button>
          {meeting.meetingLink && !isPast && (
            <Button href={meeting.meetingLink}>
              <Icon name="video" size={16} />
              Join call
              <span className="visually-hidden"> (opens in a new tab)</span>
            </Button>
          )}
        </>
      }
    >
      <dl className="meeting-dialog__details">
        <div>
          <dt>
            <Icon name="clock" size={16} />
            When
          </dt>
          <dd>
            {formatTimeRange(meeting.start, meeting.end)}
            <span className="text-muted"> · {formatDuration(minutes)}</span>
          </dd>
        </div>
        <div>
          <dt>
            <Icon name="users" size={16} />
            Guests
          </dt>
          <dd>
            <ul className="meeting-dialog__guests">
              {[meeting.alumni, meeting.student].map((p) => (
                <li key={p.id}>
                  <Avatar user={p} size="sm" />
                  {fullName(p)}
                  {p.id === viewer.id && <span className="text-muted"> (you)</span>}
                </li>
              ))}
            </ul>
          </dd>
        </div>
        {meeting.topic && (
          <div>
            <dt>
              <Icon name="chat" size={16} />
              About
            </dt>
            <dd>{meeting.topic}</dd>
          </div>
        )}
        <div>
          <dt>
            <Icon name="video" size={16} />
            Where
          </dt>
          <dd>
            {meeting.meetingLink ? (
              <a href={meeting.meetingLink} target="_blank" rel="noreferrer">
                {meeting.meetingLink}
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            ) : (
              meeting.location || 'To be decided'
            )}
          </dd>
        </div>
      </dl>
    </Dialog>
  )
}
