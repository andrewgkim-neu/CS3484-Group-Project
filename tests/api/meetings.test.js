// Coffee chats (F-G1–F-G5, F-H3). After prototype testing (TF2) only alumni send
// invites, as cards in the chat; the student accepts or declines. Accepting puts
// the chat on both calendars. The test clock is frozen at 2026-11-19 12:00 UTC.
import { describe, expect, it } from 'vitest'
import {
  cancelCoffeeInvite,
  cancelMeeting,
  getConversation,
  getMeetings,
  getPendingCoffeeInvites,
  respondToCoffeeInvite,
  sendCoffeeInvite,
} from '../../src/api'

const invite = (overrides = {}) =>
  sendCoffeeInvite({
    alumniId: 'a2',
    studentId: 's2',
    start: '2026-11-25T15:00:00.000Z',
    durationMinutes: 30,
    description: 'Talk about co-op at Amazon',
    meetingLink: 'https://zoom.us/j/1',
    ...overrides,
  })

describe('sending a coffee chat invite (F-G1–F-G3)', () => {
  it('adds a pending invite card to the conversation', async () => {
    const { conversationId, message } = await invite()
    expect(message.type).toBe('coffee_invite')
    expect(message.invite).toMatchObject({
      status: 'pending',
      durationMinutes: 30,
      end: '2026-11-25T15:30:00.000Z',
    })
    const convo = await getConversation(conversationId, 'a2')
    expect(convo.messages.at(-1).id).toBe(message.id)
  })

  it('only lets alumni send invites, and only to students', async () => {
    await expect(invite({ alumniId: 's1', studentId: 's2' })).rejects.toMatchObject({
      status: 403,
    })
    await expect(invite({ studentId: 'a1' })).rejects.toMatchObject({ status: 400 })
  })

  it('rejects times in the past, odd lengths, and bad links (F-G2)', async () => {
    await expect(invite({ start: '2026-11-18T15:00:00.000Z' })).rejects.toThrow(/future/)
    await expect(invite({ durationMinutes: 20 })).rejects.toThrow(/how long/)
    await expect(invite({ meetingLink: 'zoom' })).rejects.toThrow(/full meeting link/)
    await expect(invite({ start: '' })).rejects.toThrow(/date and time/)
  })

  it('rejects a time that overlaps a scheduled chat or a pending invite (F-G2)', async () => {
    // a5 already has mt1 with s1 on Nov 21, 16:00–16:30.
    await expect(
      invite({ alumniId: 'a5', start: '2026-11-21T16:15:00.000Z' }),
    ).rejects.toMatchObject({ status: 409 })
    await invite()
    await expect(
      invite({ studentId: 's3', start: '2026-11-25T15:15:00.000Z' }),
    ).rejects.toMatchObject({ status: 409 })
    // Back-to-back is fine.
    await expect(
      invite({ studentId: 's3', start: '2026-11-25T15:30:00.000Z' }),
    ).resolves.toBeTruthy()
  })
})

describe('answering an invite (F-G4)', () => {
  it('F-G4, DR6: accepting puts exactly one chat on both calendars', async () => {
    const { conversationId, message } = await invite()
    const { message: answered, meeting } = await respondToCoffeeInvite({
      conversationId,
      messageId: message.id,
      responderId: 's2',
      status: 'accepted',
    })
    expect(answered.invite.status).toBe('accepted')
    expect(answered.invite.meetingId).toBe(meeting.id)
    expect(meeting).toMatchObject({ alumniId: 'a2', studentId: 's2', status: 'scheduled' })
    expect(meeting.alumni.firstName).toBeTruthy()
    expect((await getMeetings('s2')).map((m) => m.id)).toContain(meeting.id)
    expect((await getMeetings('a2')).map((m) => m.id)).toContain(meeting.id)
  })

  it('declining does not create a meeting', async () => {
    const { conversationId, message } = await invite()
    const result = await respondToCoffeeInvite({
      conversationId,
      messageId: message.id,
      responderId: 's2',
      status: 'declined',
    })
    expect(result.meeting).toBeNull()
    expect(await getMeetings('s2')).toHaveLength(1) // just the seeded mt2
  })

  it('the sender cannot answer, and an invite can only be answered once', async () => {
    const { conversationId, message } = await invite()
    const answer = (responderId, status = 'accepted') =>
      respondToCoffeeInvite({ conversationId, messageId: message.id, responderId, status })
    await expect(answer('a2')).rejects.toMatchObject({ status: 403 })
    await expect(answer('s2', 'maybe')).rejects.toThrow(/accepted or declined/)
    await answer('s2')
    await expect(answer('s2', 'declined')).rejects.toMatchObject({ status: 409 })
  })

  it('the alum can cancel an invite that has not been answered', async () => {
    const { conversationId, message } = await invite()
    await expect(
      cancelCoffeeInvite({ conversationId, messageId: message.id, alumniId: 'a1' }),
    ).rejects.toMatchObject({ status: 403 })
    const cancelled = await cancelCoffeeInvite({
      conversationId,
      messageId: message.id,
      alumniId: 'a2',
    })
    expect(cancelled.invite.status).toBe('cancelled')
  })

  it('lists pending invites for both people, soonest first', async () => {
    await invite({ start: '2026-11-27T15:00:00.000Z' })
    const pending = await getPendingCoffeeInvites('s2')
    expect(pending.map((p) => p.message.invite.start)).toEqual(['2026-11-27T15:00:00.000Z'])
    expect(pending[0].otherUser.id).toBe('a2')
    expect((await getPendingCoffeeInvites('s1')).map((p) => p.message.id)).toEqual(['m22'])
  })
})

describe('the calendar (F-H1–F-H3)', () => {
  it('lists the user’s meetings soonest first, with both people', async () => {
    const meetings = await getMeetings('s1')
    expect(meetings.map((m) => m.id)).toEqual(['mt1', 'mt3'])
    expect(meetings[0].alumni.id).toBe('a5')
    expect(meetings[0].student.id).toBe('s1')
  })

  it('either person can cancel, and the other sees a note in the chat', async () => {
    await cancelMeeting('mt3', 's1')
    expect((await getMeetings('s1')).map((m) => m.id)).toEqual(['mt1'])
    expect((await getMeetings('s1', { includeCancelled: true })).map((m) => m.id)).toContain('mt3')
    const convo = await getConversation('c1', 'a1')
    expect(convo.messages.at(-1).body).toMatch(/cancelled our coffee chat/)
    expect(convo.messages.find((m) => m.id === 'm23').invite.status).toBe('cancelled')
  })

  it('only the two people in a chat can cancel it', async () => {
    await expect(cancelMeeting('mt3', 's2')).rejects.toMatchObject({ status: 403 })
    await expect(cancelMeeting('nope', 's1')).rejects.toMatchObject({ status: 404 })
  })
})
