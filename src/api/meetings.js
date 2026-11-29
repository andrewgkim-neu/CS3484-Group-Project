// Coffee chats on the calendar.
//
// How a coffee chat happens (prototype testing finding TF2, requirements F-G1–F-G5):
//   1. An alum sends a coffee-chat invite in a conversation (sendCoffeeInvite).
//   2. The student accepts or declines it (respondToCoffeeInvite).
//   3. Accepting creates a meeting here, on both people's calendars.
// Invites live in conversations.js because they show up as cards in the chat.
//
// All times are ISO 8601 strings in UTC (e.g. "2026-11-24T14:00:00.000Z").
// Format them for display with formatDateTime() from src/utils/format.js.

import { MESSAGE_TYPES } from '../constants'
import { ApiError, clone, commit, db, delay, findUser, newId, now, toPublicUser } from './db'

const byStart = (a, b) => a.start.localeCompare(b.start)

export function withPeople(meeting) {
  return {
    ...clone(meeting),
    alumni: toPublicUser(findUser(meeting.alumniId)),
    student: toPublicUser(findUser(meeting.studentId)),
  }
}

/**
 * Meetings the user is part of (as student or alum), soonest first.
 * Each meeting includes `alumni` and `student` user objects.
 * @param {{ includeCancelled?: boolean }} options
 */
export async function getMeetings(userId, { includeCancelled = false } = {}) {
  await delay()
  return db()
    .meetings.filter((m) => m.alumniId === userId || m.studentId === userId)
    .filter((m) => includeCancelled || m.status !== 'cancelled')
    .sort(byStart)
    .map(withPeople)
}

/** True if [start, end) overlaps one of the user's scheduled meetings. */
export function overlapsMeeting(userId, start, end) {
  return db().meetings.some(
    (m) =>
      m.status === 'scheduled' &&
      (m.alumniId === userId || m.studentId === userId) &&
      m.start < end &&
      start < m.end,
  )
}

/**
 * Either participant can cancel a scheduled chat (F-H3). The other person
 * sees a note in their conversation, so nobody is left waiting.
 */
export async function cancelMeeting(meetingId, cancelledById) {
  await delay()
  const meeting = db().meetings.find((m) => m.id === meetingId)
  if (!meeting) throw new ApiError('Meeting not found', 404)
  if (cancelledById && ![meeting.alumniId, meeting.studentId].includes(cancelledById)) {
    throw new ApiError('Only the people in this chat can cancel it', 403)
  }
  meeting.status = 'cancelled'

  const convo = db().conversations.find(
    (c) =>
      c.participantIds.includes(meeting.alumniId) && c.participantIds.includes(meeting.studentId),
  )
  if (convo && cancelledById) {
    const when = new Date(meeting.start).toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
    convo.messages.push({
      id: newId('m'),
      senderId: cancelledById,
      type: MESSAGE_TYPES.TEXT,
      body: `I cancelled our coffee chat on ${when}.`,
      createdAt: now(),
    })
    const invite = convo.messages.find((m) => m.invite?.meetingId === meetingId)
    if (invite) invite.invite.status = 'cancelled'
  }
  commit()
  return withPeople(meeting)
}
