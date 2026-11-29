// Data requirements (docs/REQUIREMENTS.md, DR1–DR9) that aren't covered by
// the per-area API tests.

import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  completeOnboarding,
  getUser,
  resetMockData,
  signup,
  updateUser,
  verifyEmail,
} from '../../src/api'
import { formatDateTime, formatTime, setDisplayTimeZone } from '../../src/utils/format'

afterEach(() => setDisplayTimeZone(undefined))

describe('DR1 Changes persist across reloads', () => {
  it('DR1: a change is still there after the app reloads from localStorage', async () => {
    await updateUser('s1', { bio: 'Saved across reloads' })
    expect(
      JSON.parse(localStorage.getItem('hc:db')).data.users.find((u) => u.id === 's1').bio,
    ).toBe('Saved across reloads')
    // A fresh copy of the API module is what a page reload would load.
    vi.resetModules()
    const reloaded = await import('../../src/api')
    expect((await reloaded.getUser('s1')).bio).toBe('Saved across reloads')
  })
})

describe('DR3 Times are stored in UTC and shown in local time', () => {
  it('DR3: the same moment shows as 10:00 AM in Boston and 7:00 AM in Seattle', () => {
    const iso = '2026-11-25T15:00:00Z'
    setDisplayTimeZone('America/New_York')
    expect(formatTime(iso)).toBe('10:00 AM')
    expect(formatDateTime(iso)).toMatch(/Wed, Nov 25,? 10:00 AM/)
    setDisplayTimeZone('America/Los_Angeles')
    expect(formatTime(iso)).toBe('7:00 AM')
  })
})

describe('DR4 Profile fields', () => {
  it('DR4: a student profile has every field in the data model', async () => {
    const student = await getUser('s1')
    for (const key of [
      'firstName',
      'lastName',
      'pronouns',
      'gradYear',
      'major',
      'minor',
      'bio',
      'targetCompanies',
      'targetRoles',
      'skills',
      'workHistory',
      'resume',
      'links',
    ]) {
      expect(student).toHaveProperty(key)
    }
    expect(student.resume).toHaveProperty('fileName')
    expect(student.links).toHaveProperty('linkedin')
  })

  it('DR4: an alum profile has every field, and onboarding saves them', async () => {
    const alum = await getUser('a1')
    for (const key of [
      'firstName',
      'lastName',
      'pronouns',
      'gradYear',
      'major',
      'currentTitle',
      'currentCompany',
      'location',
      'bio',
      'jobHistory',
      'skills',
      'networkingStatus',
      'links',
    ]) {
      expect(alum).toHaveProperty(key)
    }
    const { user } = await signup({
      email: 'new.alum@northeastern.edu',
      password: 'secret!123',
      firstName: 'New',
      lastName: 'Alum',
      role: 'alumni',
    }).then((u) => ({ user: u }))
    await verifyEmail(user.id, '123456')
    const done = await completeOnboarding(user.id, {
      major: 'Computer Science',
      secondMajor: 'Mathematics',
      currentTitle: 'SWE',
      currentCompany: 'Acme',
      networkingStatus: 'open_to_chat',
      profileVisibleToStudents: false,
    })
    expect(done).toMatchObject({
      secondMajor: 'Mathematics',
      networkingStatus: 'open_to_chat',
      profileVisibleToStudents: false,
    })
  })
})

describe('DR5 Networking status is always a defined value', () => {
  it('DR5: an unknown networking status is rejected and nothing changes', async () => {
    await expect(updateUser('a1', { networkingStatus: 'bogus' })).rejects.toThrow(
      /valid networking status/,
    )
    expect((await getUser('a1')).networkingStatus).toBe('open_to_referrals')
    await expect(updateUser('a1', { networkingStatus: 'not_available' })).resolves.toMatchObject({
      networkingStatus: 'not_available',
    })
  })

  it('DR5: onboarding checks it too', async () => {
    const user = await signup({
      email: 'another.alum@northeastern.edu',
      password: 'secret!123',
      firstName: 'Another',
      lastName: 'Alum',
      role: 'alumni',
    })
    await expect(completeOnboarding(user.id, { networkingStatus: 'maybe' })).rejects.toThrow()
  })
})

describe('DR9 Reset mock data', () => {
  it('DR9: resetting brings back the seed data', async () => {
    await updateUser('s1', { bio: 'Temporary' })
    resetMockData()
    expect((await getUser('s1')).bio).toMatch(/Third-year CS student/)
  })
})
