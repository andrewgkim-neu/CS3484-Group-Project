import { describe, expect, it } from 'vitest'
import {
  formatMonth,
  formatMonthRange,
  isVisibleToStudents,
  majorsLabel,
} from '../../src/pages/profile/profileFormat'
import { SECTIONS, sectionsFor, sectionTitle } from '../../src/pages/profile/sections'
import * as v from '../../src/pages/profile/sections/validation'

const section = (id) => SECTIONS.find((s) => s.id === id)
const student = { id: 's1', role: 'student', firstName: 'Alex', lastName: 'Chen' }
const alum = { id: 'a1', role: 'alumni', firstName: 'Maria', lastName: 'Gonzalez' }

describe('profile formatting', () => {
  it('formats YYYY-MM months and ranges', () => {
    expect(formatMonth('2022-03')).toBe('Mar 2022')
    expect(formatMonth('')).toBe('')
    expect(formatMonth('March')).toBe('')
    expect(formatMonthRange('2019-07', '2022-02')).toBe('Jul 2019 – Feb 2022')
    expect(formatMonthRange('2022-03', null)).toBe('Mar 2022 – Present')
    expect(formatMonthRange('', '2022-03')).toBe('')
  })

  it('F-D3: joins combined majors', () => {
    expect(majorsLabel({ major: 'Computer Science', secondMajor: 'Mathematics' })).toBe(
      'Computer Science + Mathematics',
    )
    expect(majorsLabel({ major: 'Physics' })).toBe('Physics')
  })

  it('F-E4: alumni are visible to students unless they turn it off', () => {
    expect(isVisibleToStudents({})).toBe(true)
    expect(isVisibleToStudents({ profileVisibleToStudents: true })).toBe(true)
    expect(isVisibleToStudents({ profileVisibleToStudents: false })).toBe(false)
  })
})

describe('F-E9 profile validation rules', () => {
  it('requires values', () => {
    expect(v.required('  ', 'First name')).toBe('First name is required')
    expect(v.required('Alex', 'First name')).toBe('')
  })

  it('checks graduation years', () => {
    expect(v.gradYear('')).toBe('Graduation year is required')
    expect(v.gradYear('27')).toMatch(/4-digit/)
    expect(v.gradYear('3000')).toMatch(/4-digit/)
    expect(v.gradYear('2027')).toBe('')
  })

  it('accepts empty or full http(s) links only', () => {
    expect(v.url('')).toBe('')
    expect(v.url('https://linkedin.com/in/alex')).toBe('')
    expect(v.url('linkedin.com/in/alex')).toMatch(/full link/)
    expect(v.url('https://nope')).toMatch(/full link/)
  })

  it('rejects an end month before the start month', () => {
    expect(v.dateOrder('2022-05', '2022-01')).toMatch(/after the start/)
    expect(v.dateOrder('2022-01', '2022-05')).toBe('')
    expect(v.dateOrder('2022-01', '')).toBe('')
  })

  it('only accepts PDF resumes up to 5 MB', () => {
    expect(v.resumeFile({ name: 'cv.pdf', size: 1000 })).toBe('')
    expect(v.resumeFile({ name: 'cv.PNG', size: 1000 })).toMatch(/PDF/)
    expect(v.resumeFile({ name: 'cv.pdf', size: v.MAX_RESUME_BYTES + 1 })).toMatch(/5 MB/)
  })
})

describe('F-E6 profile sections', () => {
  it('gives students and alumni the right sections', () => {
    expect(sectionsFor(student).map((s) => s.id)).toEqual([
      'personal',
      'education',
      'workHistory',
      'careerGoals',
      'skills',
      'links',
    ])
    expect(sectionsFor(alum).map((s) => s.id)).toEqual([
      'personal',
      'education',
      'currentRole',
      'workHistory',
      'skills',
      'networking',
      'links',
    ])
  })

  it('shows other people the prototype’s sections, in the prototype’s order', () => {
    expect(sectionsFor(alum, { publicOnly: true }).map((s) => s.id)).toEqual([
      'personal',
      'workHistory',
      'networking',
      'education',
      'skills',
      'links',
    ])
    // Current Role is already in the sidebar
    expect(sectionsFor(alum, { publicOnly: true }).map((s) => s.id)).not.toContain('currentRole')
  })

  it('splits My Profile into the prototype’s two columns', () => {
    const column = (side) =>
      sectionsFor(alum)
        .filter((s) => s.column === side)
        .map((s) => s.id)
    expect(column('left')).toEqual(['personal', 'education', 'networking'])
    expect(column('right')).toEqual(['currentRole', 'workHistory', 'skills', 'links'])
  })

  it('titles sections for the viewer', () => {
    expect(sectionTitle(section('links'), student)).toBe('Resume & Links')
    expect(sectionTitle(section('links'), alum)).toBe('Links')
    expect(sectionTitle(section('personal'), alum, { publicView: true })).toBe('About Me')
    expect(sectionTitle(section('education'), alum, { publicView: true })).toBe(
      'Northeastern Details',
    )
  })

  it('F-E8: education saves the graduation year as a number and the right extra major field', () => {
    const edu = section('education')
    const draft = {
      major: 'Computer Science',
      minor: 'Physics',
      secondMajor: 'Math',
      gradYear: ' 2027 ',
    }
    expect(edu.toPatch(draft, student)).toEqual({
      major: 'Computer Science',
      gradYear: 2027,
      minor: 'Physics',
    })
    expect(edu.toPatch(draft, alum)).toEqual({
      major: 'Computer Science',
      gradYear: 2027,
      secondMajor: 'Math',
    })
  })

  it('F-E8: work history saves to workHistory (students) or jobHistory (alumni)', () => {
    const work = section('workHistory')
    const draft = {
      entries: [
        { company: ' Wayfair ', title: 'SWE', startDate: '2026-01', endDate: '', description: 'x' },
      ],
    }
    expect(work.toPatch(draft, student)).toEqual({
      workHistory: [
        { company: 'Wayfair', title: 'SWE', startDate: '2026-01', endDate: null, description: 'x' },
      ],
    })
    expect(Object.keys(work.toPatch(draft, alum))).toEqual(['jobHistory'])
  })

  it('F-E9: work history reports errors per position', () => {
    const errors = section('workHistory').validate({
      entries: [
        { company: 'Google', title: 'SWE', startDate: '', endDate: '' },
        { company: '', title: '', startDate: '2024-05', endDate: '2024-01' },
      ],
    })
    expect(errors).toEqual({
      'entries.1.title': 'Job title is required',
      'entries.1.company': 'Company is required',
      'entries.1.endDate': 'End date must be after the start date',
    })
  })

  it('links are edited as Platform + URL rows and saved as an object (F-B7)', () => {
    const links = section('links')
    const user = { ...student, links: { linkedin: 'https://linkedin.com/in/a', github: '' } }
    expect(links.pick(user).links).toEqual([
      { platform: 'linkedin', url: 'https://linkedin.com/in/a' },
    ])
    const draft = {
      links: [
        { platform: 'linkedin', url: ' https://linkedin.com/in/b ' },
        { platform: 'portfolio', url: '' }, // empty rows are dropped
      ],
      resume: { fileName: 'cv.pdf' },
    }
    expect(links.toPatch(draft, user)).toEqual({
      links: { linkedin: 'https://linkedin.com/in/b' },
      resume: { fileName: 'cv.pdf' },
    })
    expect(links.validate({ links: [{ platform: 'github', url: 'github.com/a' }] })).toEqual({
      'links.0': 'Enter a full link, like https://linkedin.com/in/you',
    })
  })

  it('a profile with no links starts with one empty LinkedIn row', () => {
    expect(section('links').pick({ ...student, links: {} }).links).toEqual([
      { platform: 'linkedin', url: '' },
    ])
  })
})
