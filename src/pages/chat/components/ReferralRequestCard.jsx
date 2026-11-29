import { useState } from 'react'
import { respondToReferral } from '../../../api'
import { Button, ConfirmDialog } from '../../../components'
import { REFERRAL_STATUSES } from '../../../constants'
import { formatDateTime } from '../../../utils/format'
import RequestCard from './RequestCard'

const STATUS = {
  [REFERRAL_STATUSES.PENDING]: { label: 'Pending', tone: 'warning' },
  [REFERRAL_STATUSES.ACCEPTED]: { label: 'Accepted', tone: 'success' },
  [REFERRAL_STATUSES.DECLINED]: { label: 'Declined', tone: 'neutral' },
}

/**
 * A student's referral request in the thread (F-F8). The alum it was sent to
 * gets Accept / Decline while it's pending (F-F9); Decline asks first (IR7).
 * Both people see the same status.
 */
export default function ReferralRequestCard({ message, conversationId, viewer, otherUser }) {
  const { referral } = message
  const isRecipient = message.senderId !== viewer.id
  const pending = referral.status === REFERRAL_STATUSES.PENDING
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState('')
  const [confirmingDecline, setConfirmingDecline] = useState(false)

  const respond = async (status) => {
    setBusy(status)
    setError('')
    try {
      await respondToReferral({
        conversationId,
        messageId: message.id,
        responderId: viewer.id,
        status,
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(null)
      setConfirmingDecline(false)
    }
  }

  const details = [
    ['Company', referral.company],
    ['Role', referral.role],
    referral.jobLink && [
      'Job posting',
      <a key="link" href={referral.jobLink} target="_blank" rel="noreferrer">
        View posting
        <span className="visually-hidden"> (opens in a new tab)</span>
      </a>,
    ],
    referral.resumeFileName && ['Resume', referral.resumeFileName],
  ].filter(Boolean)

  let footer = null
  if (pending && !isRecipient) footer = `Waiting for ${otherUser.firstName} to respond.`
  if (!pending && referral.respondedAt) {
    const who = isRecipient ? 'You' : otherUser.firstName
    footer = `${who} ${referral.status} this on ${formatDateTime(referral.respondedAt)}.`
  }

  return (
    <>
      <RequestCard
        icon="briefcase"
        title="Referral request"
        status={STATUS[referral.status]}
        details={details}
        note={message.body}
        error={error}
        footer={footer}
        actions={
          pending &&
          isRecipient && (
            <>
              <Button
                size="sm"
                loading={busy === REFERRAL_STATUSES.ACCEPTED}
                disabled={Boolean(busy)}
                onClick={() => respond(REFERRAL_STATUSES.ACCEPTED)}
              >
                Accept
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={Boolean(busy)}
                onClick={() => setConfirmingDecline(true)}
              >
                Decline
              </Button>
            </>
          )
        }
      />
      <ConfirmDialog
        open={confirmingDecline}
        title="Decline this referral request?"
        confirmLabel="Decline request"
        cancelLabel="Keep it"
        busy={busy === REFERRAL_STATUSES.DECLINED}
        onConfirm={() => respond(REFERRAL_STATUSES.DECLINED)}
        onCancel={() => setConfirmingDecline(false)}
      >
        {otherUser.firstName} will see that you declined. You can still keep chatting.
      </ConfirmDialog>
    </>
  )
}
