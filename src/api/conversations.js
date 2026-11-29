// Conversations and messages (including structured referral requests).
//
// A conversation is always between exactly two users. Messages live inside
// their conversation. A message is one of:
//   { type: 'text', body }
//   { type: 'referral_request', body, referral: { company, role, jobLink, resumeFileName, status, respondedAt } }
//   { type: 'coffee_invite', body, invite: { start, end, durationMinutes, description, meetingLink, status, respondedAt, meetingId } }

import {
  COFFEE_DURATIONS,
  INVITE_STATUSES,
  MESSAGE_TYPES,
  REFERRAL_STATUSES,
  ROLES,
} from '../constants'
import {
  ApiError,
  clone,
  commit,
  db,
  delay,
  findUser,
  newId,
  now,
  requireUser,
  toPublicUser,
} from './db'
import { overlapsMeeting, withPeople } from './meetings'

function findConversation(id) {
  const convo = db().conversations.find((c) => c.id === id)
  if (!convo) throw new ApiError('Conversation not found', 404)
  return convo
}

function assertParticipant(convo, userId) {
  if (!convo.participantIds.includes(userId)) {
    throw new ApiError('You are not part of this conversation', 403)
  }
}

function summarize(convo, viewerId) {
  const otherId = convo.participantIds.find((id) => id !== viewerId)
  const lastMessage = convo.messages[convo.messages.length - 1] ?? null
  return {
    id: convo.id,
    participantIds: [...convo.participantIds],
    otherUser: toPublicUser(findUser(otherId)),
    lastMessage: clone(lastMessage),
    updatedAt: lastMessage?.createdAt ?? null,
  }
}

/**
 * Conversation list for the sidebar, most recent first.
 * Each item: { id, participantIds, otherUser, lastMessage, updatedAt }
 */
export async function getConversations(userId) {
  await delay()
  return db()
    .conversations.filter((c) => c.participantIds.includes(userId))
    .map((c) => summarize(c, userId))
    .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
}

/** Full conversation with all messages, plus `otherUser`. */
export async function getConversation(conversationId, viewerId) {
  await delay()
  const convo = findConversation(conversationId)
  assertParticipant(convo, viewerId)
  return { ...summarize(convo, viewerId), messages: clone(convo.messages) }
}

/**
 * Find the conversation between two users, creating an empty one if needed.
 * This is what /chat/:userId uses. Returns the same shape as getConversation.
 */
export async function getOrCreateConversation(userId, otherUserId) {
  await delay()
  requireUser(userId)
  requireUser(otherUserId)
  if (userId === otherUserId) throw new ApiError("You can't message yourself")

  const before = db().conversations.length
  const convo = findOrCreateBetween(userId, otherUserId)
  if (db().conversations.length !== before) commit()
  return { ...summarize(convo, userId), messages: clone(convo.messages) }
}

/** Send a plain text message. Returns the new message. */
export async function sendMessage({ conversationId, senderId, body }) {
  await delay()
  const convo = findConversation(conversationId)
  assertParticipant(convo, senderId)
  if (!body?.trim()) throw new ApiError('Message cannot be empty')

  const message = {
    id: newId('m'),
    senderId,
    type: MESSAGE_TYPES.TEXT,
    body: body.trim(),
    createdAt: now(),
  }
  convo.messages.push(message)
  commit()
  return clone(message)
}

/**
 * Student → alum referral request, sent as a special message.
 * @param {{ conversationId: string, senderId: string, company: string, role: string, jobLink?: string, resumeFileName?: string, body?: string }} input
 */
export async function sendReferralRequest({
  conversationId,
  senderId,
  company,
  role,
  jobLink = '',
  resumeFileName = '',
  body = '',
}) {
  await delay()
  const convo = findConversation(conversationId)
  assertParticipant(convo, senderId)
  if (requireUser(senderId).role !== ROLES.STUDENT) {
    throw new ApiError('Only students can request referrals', 403)
  }
  if (!company?.trim() || !role?.trim()) throw new ApiError('Company and role are required')

  const message = {
    id: newId('m'),
    senderId,
    type: MESSAGE_TYPES.REFERRAL_REQUEST,
    body: body.trim(),
    referral: {
      company: company.trim(),
      role: role.trim(),
      jobLink: jobLink.trim(),
      resumeFileName,
      status: REFERRAL_STATUSES.PENDING,
      respondedAt: null,
    },
    createdAt: now(),
  }
  convo.messages.push(message)
  commit()
  return clone(message)
}

/**
 * Alum accepts or declines a referral request.
 * @param {{ conversationId: string, messageId: string, responderId: string, status: 'accepted'|'declined' }} input
 */
export async function respondToReferral({ conversationId, messageId, responderId, status }) {
  await delay()
  const convo = findConversation(conversationId)
  assertParticipant(convo, responderId)
  if (![REFERRAL_STATUSES.ACCEPTED, REFERRAL_STATUSES.DECLINED].includes(status)) {
    throw new ApiError('Status must be accepted or declined')
  }
  const message = convo.messages.find((m) => m.id === messageId)
  if (!message || message.type !== MESSAGE_TYPES.REFERRAL_REQUEST) {
    throw new ApiError('Referral request not found', 404)
  }
  if (message.senderId === responderId)
    throw new ApiError("You can't respond to your own request", 403)

  message.referral.status = status
  message.referral.respondedAt = now()
  commit()
  return clone(message)
}

/**
 * Pending referral requests sent to an alum, newest first.
 * Each item: { conversationId, message, student }
 */
export async function getPendingReferralRequests(alumniId) {
  await delay()
  return db()
    .conversations.filter((c) => c.participantIds.includes(alumniId))
    .flatMap((c) =>
      c.messages
        .filter(
          (m) =>
            m.type === MESSAGE_TYPES.REFERRAL_REQUEST &&
            m.senderId !== alumniId &&
            m.referral.status === REFERRAL_STATUSES.PENDING,
        )
        .map((m) => ({
          conversationId: c.id,
          message: clone(m),
          student: toPublicUser(findUser(m.senderId)),
        })),
    )
    .sort((a, b) => b.message.createdAt.localeCompare(a.message.createdAt))
}

function findOrCreateBetween(userId, otherUserId) {
  let convo = db().conversations.find(
    (c) => c.participantIds.includes(userId) && c.participantIds.includes(otherUserId),
  )
  if (!convo) {
    convo = { id: newId('c'), participantIds: [userId, otherUserId], messages: [] }
    db().conversations.push(convo)
  }
  return convo
}

/**
 * Alum → student coffee-chat invite, sent as a card in their conversation
 * (F-G1–F-G3). Rejected (F-G2 "Invite Error") if it's not in the future,
 * the length isn't one of COFFEE_DURATIONS, the link isn't a full URL, or it
 * overlaps a chat already on the alum's calendar or a pending invite.
 * @param {{ alumniId: string, studentId: string, start: string, durationMinutes: number, description?: string, meetingLink?: string }} input
 * @returns {{ conversationId: string, message: object }}
 */
export async function sendCoffeeInvite({
  alumniId,
  studentId,
  start,
  durationMinutes,
  description = '',
  meetingLink = '',
}) {
  await delay()
  if (requireUser(alumniId).role !== ROLES.ALUMNI) {
    throw new ApiError('Only alumni can send coffee chat invites', 403)
  }
  if (requireUser(studentId).role !== ROLES.STUDENT) {
    throw new ApiError('Coffee chat invites go to students', 400)
  }
  const startDate = new Date(start)
  if (Number.isNaN(startDate.getTime())) throw new ApiError('Pick a date and time')
  if (startDate <= new Date()) throw new ApiError('Pick a time in the future')
  if (!COFFEE_DURATIONS.includes(Number(durationMinutes))) {
    throw new ApiError('Pick how long the chat will be')
  }
  const link = meetingLink.trim()
  if (link && !/^https?:\/\/\S+\.\S+/i.test(link)) {
    throw new ApiError('Enter a full meeting link, like https://zoom.us/j/123')
  }

  const startIso = startDate.toISOString()
  const endIso = new Date(startDate.getTime() + Number(durationMinutes) * 60_000).toISOString()
  const pendingOverlap = db().conversations.some((c) =>
    c.messages.some(
      (m) =>
        m.type === MESSAGE_TYPES.COFFEE_INVITE &&
        m.senderId === alumniId &&
        m.invite.status === INVITE_STATUSES.PENDING &&
        m.invite.start < endIso &&
        startIso < m.invite.end,
    ),
  )
  if (overlapsMeeting(alumniId, startIso, endIso) || pendingOverlap) {
    throw new ApiError('That time overlaps another coffee chat on your calendar', 409)
  }

  const convo = findOrCreateBetween(alumniId, studentId)
  const message = {
    id: newId('m'),
    senderId: alumniId,
    type: MESSAGE_TYPES.COFFEE_INVITE,
    body: description.trim(),
    invite: {
      start: startIso,
      end: endIso,
      durationMinutes: Number(durationMinutes),
      description: description.trim(),
      meetingLink: link,
      status: INVITE_STATUSES.PENDING,
      respondedAt: null,
      meetingId: null,
    },
    createdAt: now(),
  }
  convo.messages.push(message)
  commit()
  return { conversationId: convo.id, message: clone(message) }
}

function findInvite(conversationId, messageId) {
  const convo = findConversation(conversationId)
  const message = convo.messages.find((m) => m.id === messageId)
  if (!message || message.type !== MESSAGE_TYPES.COFFEE_INVITE) {
    throw new ApiError('Coffee chat invite not found', 404)
  }
  return { convo, message }
}

/**
 * The student accepts or declines a pending invite (F-G4). Accepting puts the
 * chat on both calendars and returns { message, meeting }.
 */
export async function respondToCoffeeInvite({ conversationId, messageId, responderId, status }) {
  await delay()
  const { convo, message } = findInvite(conversationId, messageId)
  assertParticipant(convo, responderId)
  if (message.senderId === responderId) {
    throw new ApiError("You can't respond to your own invite", 403)
  }
  if (![INVITE_STATUSES.ACCEPTED, INVITE_STATUSES.DECLINED].includes(status)) {
    throw new ApiError('Status must be accepted or declined')
  }
  if (message.invite.status !== INVITE_STATUSES.PENDING) {
    throw new ApiError('This invite was already answered or cancelled', 409)
  }
  message.invite.status = status
  message.invite.respondedAt = now()

  let meeting = null
  if (status === INVITE_STATUSES.ACCEPTED) {
    meeting = {
      id: newId('mt'),
      alumniId: message.senderId,
      studentId: responderId,
      start: message.invite.start,
      end: message.invite.end,
      topic: message.invite.description,
      location: message.invite.meetingLink ? 'Video call' : 'To be decided',
      meetingLink: message.invite.meetingLink,
      status: 'scheduled',
      createdAt: now(),
    }
    db().meetings.push(meeting)
    message.invite.meetingId = meeting.id
  }
  commit()
  return { message: clone(message), meeting: meeting && withPeople(meeting) }
}

/** The alum takes back an invite the student hasn't answered yet (F-G3). */
export async function cancelCoffeeInvite({ conversationId, messageId, alumniId }) {
  await delay()
  const { message } = findInvite(conversationId, messageId)
  if (message.senderId !== alumniId) throw new ApiError('Only the sender can cancel', 403)
  if (message.invite.status !== INVITE_STATUSES.PENDING) {
    throw new ApiError('Only a pending invite can be cancelled', 409)
  }
  message.invite.status = INVITE_STATUSES.CANCELLED
  message.invite.respondedAt = now()
  commit()
  return clone(message)
}

/**
 * Coffee-chat invites involving a user that are still waiting for an answer.
 * Each item: { conversationId, message, otherUser }.
 */
export async function getPendingCoffeeInvites(userId) {
  await delay()
  return db()
    .conversations.filter((c) => c.participantIds.includes(userId))
    .flatMap((c) =>
      c.messages
        .filter(
          (m) =>
            m.type === MESSAGE_TYPES.COFFEE_INVITE && m.invite.status === INVITE_STATUSES.PENDING,
        )
        .map((m) => ({
          conversationId: c.id,
          message: clone(m),
          otherUser: toPublicUser(findUser(c.participantIds.find((id) => id !== userId))),
        })),
    )
    .sort((a, b) => a.message.invite.start.localeCompare(b.message.invite.start))
}
