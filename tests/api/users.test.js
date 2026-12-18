import { describe, expect, it } from 'vitest'
import {
  dismissSuggestion,
  getAlumni,
  getSuggestedAlumni,
  restoreSuggestion,
  getUser,
  searchAlumni,
  updateUser,
  login,
} from '../../src/api'

const ids = (users) => users.map((u) => u.id).sort()

describe('getUser / getAlumni', () => {
  it('DR2: returns a user without the password', async () => {
    const user = await getUser('a1')
    expect(user.firstName).toBe('Maria')
    expect(user).not.toHaveProperty('password')
  })

  it('F-E5: 404s for an unknown id', async () => {
    await expect(getUser('nope')).rejects.toMatchObject({ status: 404 })
  })

  it('lists only alumni', async () => {
    const alumni = await getAlumni()
    expect(alumni.length).toBeGreaterThan(0)
    expect(alumni.every((u) => u.role === 'alumni')).toBe(true)
  })
})

describe('searchAlumni', () => {
  it('F-D7: returns every alum when no filters are given', async () => {
    expect(ids(await searchAlumni())).toEqual(ids(await getAlumni()))
  })

  it('F-D2: filters by major', async () => {
    const results = await searchAlumni({ major: 'Data Science' })
    expect(ids(results)).toEqual(['a3', 'a7'])
  })

  it('F-D4: filters by company, including past companies, case-insensitively', async () => {
    expect(ids(await searchAlumni({ company: 'hubspot' }))).toEqual(['a2', 'a8'])
    // Maria used to work at Wayfair
    expect(ids(await searchAlumni({ company: 'Wayfair' }))).toEqual(['a1'])
  })

  it('F-D4: several companies match an alum at ANY of them', async () => {
    expect(ids(await searchAlumni({ company: ['Wayfair', 'hubspot'] }))).toEqual(['a1', 'a2', 'a8'])
  })

  it('F-D4: filters by job role', async () => {
    expect(ids(await searchAlumni({ role: 'product' }))).toEqual(['a2', 'a6'])
  })

  it('F-D4: a role matches other forms of the same words', async () => {
    const engineers = ids(await searchAlumni({ role: 'Software Engineer' }))
    expect(engineers).toContain('a1')
    expect(ids(await searchAlumni({ role: 'Software Engineering' }))).toEqual(engineers)
    expect(ids(await searchAlumni({ role: 'software engineers' }))).toEqual(engineers)
  })

  it('F-D1: matches keywords against name, title, and skills', async () => {
    expect(ids(await searchAlumni({ query: 'maria' }))).toEqual(['a1'])
    expect(ids(await searchAlumni({ query: 'kubernetes' }))).toEqual(['a1'])
  })

  it('F-D5: combines filters with AND', async () => {
    const results = await searchAlumni({ major: 'Computer Science', company: 'HubSpot' })
    expect(ids(results)).toEqual(['a8'])
  })

  it('F-D2: the major filter also matches an alum’s second major', async () => {
    // Marcus (a8) is Computer Science + Business Administration
    expect(ids(await searchAlumni({ major: 'Business Administration' }))).toEqual([
      'a2',
      'a6',
      'a8',
    ])
  })

  it('F-D3: a combined-major search only returns alumni with both majors', async () => {
    const results = await searchAlumni({
      major: 'Computer Science',
      secondMajor: 'Business Administration',
    })
    expect(ids(results)).toEqual(['a8'])
    // Order of the two majors doesn't matter
    expect(
      ids(
        await searchAlumni({ major: 'Business Administration', secondMajor: 'Computer Science' }),
      ),
    ).toEqual(['a8'])
  })

  it('F-D3: a second major on its own is ignored', async () => {
    expect(ids(await searchAlumni({ secondMajor: 'Mathematics' }))).toEqual(ids(await getAlumni()))
  })

  it('F-D6: returns an empty list when nothing matches', async () => {
    expect(await searchAlumni({ company: 'No Such Company' })).toEqual([])
  })
})

describe('getSuggestedAlumni', () => {
  it('F-C1: suggests alumni who match major, target company, or target role, best first', async () => {
    const suggestions = await getSuggestedAlumni('s1')
    expect(suggestions.length).toBeGreaterThan(0)
    expect(suggestions.every((s) => s.matchReasons.length > 0)).toBe(true)
    const counts = suggestions.map((s) => s.matchReasons.length)
    expect(counts).toEqual([...counts].sort((a, b) => b - a))
  })

  it('F-C1: respects the limit', async () => {
    expect((await getSuggestedAlumni('s1', 2)).length).toBe(2)
  })

  it('tops up with alumni open to helping when there are too few matches (never "not available")', async () => {
    await updateUser('s1', { major: '', targetCompanies: [], targetRoles: [] })
    const suggestions = await getSuggestedAlumni('s1', 6)
    expect(suggestions).toHaveLength(6)
    expect(suggestions.every((s) => !s.matched)).toBe(true)
    expect(suggestions.every((s) => s.networkingStatus !== 'not_available')).toBe(true)
    // Open to referrals before open to chat
    const statuses = suggestions.map((s) => s.networkingStatus)
    const firstChat = statuses.indexOf('open_to_chat')
    expect(statuses.slice(firstChat === -1 ? statuses.length : firstChat)).not.toContain(
      'open_to_referrals',
    )
    expect(suggestions[0].matchReasons).toEqual(['Open to giving referrals'])
  })

  it('real matches always come before top-ups', async () => {
    await updateUser('s1', { targetCompanies: [], targetRoles: [] }) // keep the CS major only
    const suggestions = await getSuggestedAlumni('s1', 100)
    const firstTopUp = suggestions.findIndex((s) => !s.matched)
    expect(firstTopUp).toBeGreaterThan(0)
    expect(suggestions.slice(firstTopUp).every((s) => !s.matched)).toBe(true)
    expect(suggestions.slice(0, firstTopUp).every((s) => s.major === 'Computer Science')).toBe(true)
  })

  it('leaves out alumni the student dismissed, and the next match takes the spot', async () => {
    const before = await getSuggestedAlumni('s1', 6)
    await dismissSuggestion('s1', before[0].id)
    const after = await getSuggestedAlumni('s1', 6)
    expect(after.map((a) => a.id)).not.toContain(before[0].id)
    expect(after).toHaveLength(6) // a 7th match fills the gap
  })

  it('restoring a dismissed alum shows them again', async () => {
    const [top] = await getSuggestedAlumni('s1', 6)
    await dismissSuggestion('s1', top.id)
    await restoreSuggestion('s1', top.id)
    expect((await getSuggestedAlumni('s1', 6))[0].id).toBe(top.id)
  })

  it('dismissing the same alum twice keeps one entry; only students can dismiss', async () => {
    await dismissSuggestion('s1', 'a1')
    expect(await dismissSuggestion('s1', 'a1')).toEqual(['a1'])
    await expect(dismissSuggestion('a2', 'a1')).rejects.toMatchObject({ status: 403 })
  })
})

describe('updateUser', () => {
  it('F-E8: updates profile fields', async () => {
    const user = await updateUser('s1', { bio: 'Updated bio', skills: ['Rust'] })
    expect(user).toMatchObject({ bio: 'Updated bio', skills: ['Rust'] })
    expect((await getUser('s1')).bio).toBe('Updated bio')
  })

  it('cannot change id, role, email, or password', async () => {
    await updateUser('s1', { id: 'x', role: 'alumni', email: 'x@x.com', password: 'hacked' })
    const user = await getUser('s1')
    expect(user).toMatchObject({ id: 's1', role: 'student', email: 'alex.chen@northeastern.edu' })
    expect((await login('alex.chen@northeastern.edu', 'password')).id).toBe('s1')
  })
})

describe('settings (F-I2)', () => {
  it('merges preferences over the defaults and ignores unknown keys', async () => {
    const { updateSettings } = await import('../../src/api')
    const user = await updateSettings('a1', { meetingLength: 45, isAdmin: true })
    expect(user.settings).toMatchObject({ meetingLength: 45, profileVisible: true, timeZone: '' })
    expect(user.settings).not.toHaveProperty('isAdmin')
    const again = await updateSettings('a1', { timeZone: 'UTC' })
    expect(again.settings).toMatchObject({ meetingLength: 45, timeZone: 'UTC' })
  })

  it('hides people who turned off "Show my profile" from lists and suggestions', async () => {
    const { updateSettings, updateUser, getAlumni, getStudents, getSuggestedAlumni, searchAlumni } =
      await import('../../src/api')
    await updateUser('a1', { profileVisibleToStudents: false })
    await updateSettings('s2', { profileVisible: false })
    expect((await getAlumni()).map((u) => u.id)).not.toContain('a1')
    expect((await searchAlumni({})).map((u) => u.id)).not.toContain('a1')
    expect((await getSuggestedAlumni('s1')).map((u) => u.id)).not.toContain('a1')
    expect((await getStudents()).map((u) => u.id)).not.toContain('s2')
  })
})
