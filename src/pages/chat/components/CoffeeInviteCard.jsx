import { useState } from 'react'
import { Link } from 'react-router'
import { cancelCoffeeInvite, respondToCoffeeInvite } from '../../../api'
import { Button, ConfirmDialog, Icon } from '../../../components'
import { INVITE_STATUSES } from '../../../constants'
import { paths } from '../../../routes'
import { formatDuration, formatTimeRange, toDateInputValue } from '../../../utils/format'
import RequestCard from './RequestCard'

// Status names come from the report's dialogue map (D2) and F-G3/F-G4.
const STATUS = {
  [INVITE_STATUSES.PENDING]: { label: 'Request Pending', tone: 'warning' },
  [INVITE_STATUSES.ACCEPTED]: { label: 'Coffee Chat Confirmed', tone: 'success' },
  [INVITE_STATUSES.DECLINED]: { label: 'Request Declined', tone: 'neutral' },
  [INVITE_STATUSES.CANCELLED]: { label: 'Cancelled', tone: 'neutral' },
}

/**
 * An alum's coffee chat invite (F-G3, F-G4). The student can Accept or
 * Decline it while it's pending; the alum who sent it can Cancel request.
 * Declining and cancelling ask first (IR7). Once accepted, it links to the
 * calendar where the chat now appears.
 */
export default function CoffeeInviteCard({ message, conversationId, viewer, otherUser }) {
  const { invite } = message
  const isSender = message.senderId === viewer.id
  const pending = invite.status === INVITE_STATUSES.PENDING
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState(null) // 'decline' | 'cancel'

  const run = async (key, action) => {
    setBusy(key)
    setError('')
    try {
      await action()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(null)
      setConfirming(null)
    }
  }
  const respond = (status) =>
    run(status, () =>
      respondToCoffeeInvite({
        conversationId,
        messageId: message.id,
        responderId: viewer.id,
        status,
      }),
    )
  const cancel = () =>
    run('cancel', () =>
      cancelCoffeeInvite({ conversationId, messageId: message.id, alumniId: viewer.id }),
    )

  const details = [
    ['When', formatTimeRange(invite.start, invite.end)],
    ['Length', formatDuration(invite.durationMinutes)],
    [
      'Where',
      invite.meetingLink ? (
        <a key="link" href={invite.meetingLink} target="_blank" rel="noreferrer">
          <Icon name="video" size={16} />
          Join video call
          <span className="visually-hidden"> (opens in a new tab)</span>
        </a>
      ) : (
        'Link to be shared in the chat'
      ),
    ],
  ]

  // Every live invite links to its day on the calendar: before answering
  // (to check what else is on that day) and once confirmed.
  const calendarLink = (pending || invite.status === INVITE_STATUSES.ACCEPTED) && (
    <Link
      className="request-card__link"
      to={`${paths.calendar}?date=${toDateInputValue(invite.start)}`}
    >
      <Icon name="calendar" size={16} />
      {pending ? 'See that day in your calendar' : 'View in calendar'}
    </Link>
  )

  let buttons = null
  if (pending && !isSender) {
    buttons = (
      <>
        <Button
          size="sm"
          loading={busy === INVITE_STATUSES.ACCEPTED}
          disabled={Boolean(busy)}
          onClick={() => respond(INVITE_STATUSES.ACCEPTED)}
        >
          Accept
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={Boolean(busy)}
          onClick={() => setConfirming('decline')}
        >
          Decline
        </Button>
      </>
    )
  } else if (pending && isSender) {
    buttons = (
      <Button size="sm" variant="secondary" onClick={() => setConfirming('cancel')}>
        Cancel request
      </Button>
    )
  }
  const actions = (buttons || calendarLink) && (
    <>
      {buttons}
      {calendarLink}
    </>
  )

  const footer = pending
    ? isSender
      ? `Waiting for ${otherUser.firstName} to accept.`
      : `${otherUser.firstName} invited you to a coffee chat.`
    : null

  return (
    <>
      <RequestCard
        icon="calendar"
        title="Coffee chat"
        status={STATUS[invite.status]}
        details={details}
        note={invite.description}
        error={error}
        actions={actions}
        footer={footer}
      />
      <ConfirmDialog
        open={confirming === 'decline'}
        title="Decline this coffee chat?"
        confirmLabel="Decline chat"
        cancelLabel="Keep it"
        busy={busy === INVITE_STATUSES.DECLINED}
        onConfirm={() => respond(INVITE_STATUSES.DECLINED)}
        onCancel={() => setConfirming(null)}
      >
        {otherUser.firstName} will see that you declined. Nothing is added to your calendar.
      </ConfirmDialog>
      <ConfirmDialog
        open={confirming === 'cancel'}
        title="Cancel this request?"
        confirmLabel="Cancel request"
        cancelLabel="Keep request"
        busy={busy === 'cancel'}
        onConfirm={cancel}
        onCancel={() => setConfirming(null)}
      >
        {otherUser.firstName} won’t be able to accept it anymore.
      </ConfirmDialog>
    </>
  )
}
