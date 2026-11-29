// The sections of a profile, and everything each one needs:
//
//   id, title      – "Edit <title>" is the section's edit button (F-E6)
//   roles          – which kinds of user have this section
//   isPublic       – shown on other people's view of the profile (/profile/:id)
//   column         – 'left' | 'right' column on My Profile (Final Prototype layout)
//   icon           – heading icon name from components/icons.jsx
//   View, Fields   – read-only view and edit form (views.jsx, fields.jsx)
//   pick(user)     – the editable values, as form-friendly strings/arrays (the draft)
//   validate(d)    – { field: message } for anything wrong (F-E9)
//   toPatch(d, u)  – the changes to send to updateUser()
//
// To add a section: write a View and Fields component, then add an entry here.

import { ROLES } from '../../../constants'
import { workHistoryKey } from '../profileFormat'
import {
  CareerGoalsFields,
  CurrentRoleFields,
  EducationFields,
  LinksFields,
  NetworkingFields,
  PersonalInfoFields,
  SkillsFields,
  WorkHistorySectionFields,
} from './fields'
import * as v from './validation'
import {
  CareerGoalsView,
  CurrentRoleView,
  EducationView,
  LinksView,
  NetworkingView,
  PersonalInfoView,
  SkillsView,
  WorkHistoryView,
} from './views'

const { STUDENT, ALUMNI } = ROLES
const str = (value) => (value === null || value === undefined ? '' : String(value))
const trimmed = (value) => str(value).trim()

export const SECTIONS = [
  {
    id: 'personal',
    icon: 'user',
    title: 'Personal Info',
    publicTitle: 'About Me',
    roles: [STUDENT, ALUMNI],
    isPublic: true,
    column: 'left',
    View: PersonalInfoView,
    Fields: PersonalInfoFields,
    pick: (u) => ({
      firstName: str(u.firstName),
      lastName: str(u.lastName),
      pronouns: str(u.pronouns),
      location: str(u.location),
      bio: str(u.bio),
    }),
    validate: (d) =>
      v.compactErrors({
        firstName: v.required(d.firstName, 'First name'),
        lastName: v.required(d.lastName, 'Last name'),
      }),
    toPatch: (d, u) => ({
      firstName: trimmed(d.firstName),
      lastName: trimmed(d.lastName),
      pronouns: trimmed(d.pronouns),
      bio: trimmed(d.bio),
      ...(u.role === ALUMNI && { location: trimmed(d.location) }),
    }),
  },
  {
    id: 'education',
    icon: 'cap',
    title: 'Education',
    publicTitle: 'Northeastern Details',
    roles: [STUDENT, ALUMNI],
    isPublic: true,
    column: 'left',
    View: EducationView,
    Fields: EducationFields,
    pick: (u) => ({
      degree: str(u.degree),
      major: str(u.major),
      minor: str(u.minor),
      secondMajor: str(u.secondMajor),
      gradYear: str(u.gradYear),
    }),
    validate: (d) =>
      v.compactErrors({
        major: v.required(d.major, 'Major'),
        gradYear: v.gradYear(d.gradYear),
      }),
    toPatch: (d, u) => ({
      degree: d.degree,
      major: d.major,
      gradYear: Number(trimmed(d.gradYear)),
      ...(u.role === ALUMNI ? { secondMajor: d.secondMajor || '' } : { minor: d.minor || '' }),
    }),
  },
  {
    id: 'currentRole',
    icon: 'badge',
    title: 'Current Role',
    roles: [ALUMNI],
    isPublic: false, // already shown in the profile sidebar
    column: 'right',
    View: CurrentRoleView,
    Fields: CurrentRoleFields,
    pick: (u) => ({ currentTitle: str(u.currentTitle), currentCompany: str(u.currentCompany) }),
    validate: (d) =>
      v.compactErrors({
        currentTitle: v.required(d.currentTitle, 'Job title'),
        currentCompany: v.required(d.currentCompany, 'Company'),
      }),
    toPatch: (d) => ({
      currentTitle: trimmed(d.currentTitle),
      currentCompany: trimmed(d.currentCompany),
    }),
  },
  {
    id: 'workHistory',
    icon: 'briefcase',
    title: 'Work History',
    roles: [STUDENT, ALUMNI],
    isPublic: true,
    column: 'right',
    View: WorkHistoryView,
    Fields: WorkHistorySectionFields,
    pick: (u) => ({
      entries: (u[workHistoryKey(u.role)] ?? []).map((job) => ({
        company: str(job.company),
        title: str(job.title),
        startDate: str(job.startDate),
        endDate: str(job.endDate),
        description: str(job.description),
      })),
    }),
    validate: (d) => {
      const errors = {}
      d.entries.forEach((job, i) => {
        errors[`entries.${i}.title`] = v.required(job.title, 'Job title')
        errors[`entries.${i}.company`] = v.required(job.company, 'Company')
        errors[`entries.${i}.endDate`] = v.dateOrder(job.startDate, job.endDate)
      })
      return v.compactErrors(errors)
    },
    toPatch: (d, u) => ({
      [workHistoryKey(u.role)]: d.entries.map((job) => ({
        company: trimmed(job.company),
        title: trimmed(job.title),
        startDate: job.startDate || null,
        endDate: job.endDate || null,
        ...(u.role === STUDENT && { description: trimmed(job.description) }),
      })),
    }),
  },
  {
    id: 'careerGoals',
    icon: 'target',
    title: 'Career Goals',
    roles: [STUDENT],
    isPublic: true,
    column: 'left',
    View: CareerGoalsView,
    Fields: CareerGoalsFields,
    pick: (u) => ({
      targetCompanies: [...(u.targetCompanies ?? [])],
      targetRoles: [...(u.targetRoles ?? [])],
    }),
    validate: () => ({}),
    toPatch: (d) => ({ targetCompanies: d.targetCompanies, targetRoles: d.targetRoles }),
  },
  {
    id: 'skills',
    icon: 'tools',
    title: 'Skills',
    roles: [STUDENT, ALUMNI],
    isPublic: true,
    column: 'right',
    View: SkillsView,
    Fields: SkillsFields,
    pick: (u) => ({ skills: [...(u.skills ?? [])] }),
    validate: () => ({}),
    toPatch: (d) => ({ skills: d.skills }),
  },
  {
    id: 'networking',
    icon: 'star',
    title: 'Networking Preferences',
    roles: [ALUMNI],
    isPublic: true, // others see "I'm open to …"; the visibility setting stays private
    column: 'left',
    View: NetworkingView,
    Fields: NetworkingFields,
    pick: (u) => ({
      networkingStatus: str(u.networkingStatus),
      profileVisibleToStudents: u.profileVisibleToStudents !== false,
    }),
    validate: (d) =>
      v.compactErrors({
        networkingStatus: d.networkingStatus ? '' : 'Choose a networking status',
      }),
    toPatch: (d) => ({
      networkingStatus: d.networkingStatus,
      profileVisibleToStudents: d.profileVisibleToStudents,
    }),
  },
  {
    id: 'links',
    icon: 'link',
    title: 'Links',
    studentTitle: 'Resume & Links',
    roles: [STUDENT, ALUMNI],
    isPublic: true,
    column: 'right',
    View: LinksView,
    Fields: LinksFields,
    // Links are edited as rows of { platform, url } (LinkListField, F-B7) and
    // saved as user.links = { linkedin: '…', github: '…' }.
    pick: (u) => {
      const rows = Object.entries(u.links ?? {})
        .filter(([, url]) => url)
        .map(([platform, url]) => ({ platform, url }))
      return {
        links: rows.length ? rows : [{ platform: 'linkedin', url: '' }],
        resume: u.resume ?? null,
        resumeProblem: '',
      }
    },
    validate: (d) => {
      const errors = { resume: d.resumeProblem }
      d.links.forEach((row, i) => {
        errors[`links.${i}`] = v.url(row.url)
      })
      return v.compactErrors(errors)
    },
    toPatch: (d, u) => ({
      links: Object.fromEntries(
        d.links.filter((row) => trimmed(row.url)).map((row) => [row.platform, trimmed(row.url)]),
      ),
      ...(u.role === STUDENT && { resume: d.resume }),
    }),
  },
]

/** The sections for this user. `publicOnly` for other people's view of the profile. */
export function sectionsFor(user, { publicOnly = false } = {}) {
  const sections = SECTIONS.filter(
    (s) => s.roles.includes(user.role) && (!publicOnly || s.isPublic),
  )
  if (!publicOnly) return sections
  // Other people's view follows the prototype's order: About Me, Work History,
  // Networking Preferences, Northeastern Details, then the rest.
  return [...sections].sort((a, b) => publicRank(a) - publicRank(b))
}

const PUBLIC_ORDER = [
  'personal',
  'workHistory',
  'networking',
  'education',
  'careerGoals',
  'skills',
  'links',
]
const publicRank = (section) => PUBLIC_ORDER.indexOf(section.id)

/** The heading to show for a section, which can depend on role and view. */
export function sectionTitle(section, user, { publicView = false } = {}) {
  if (publicView && section.publicTitle) return section.publicTitle
  if (user.role === STUDENT && section.studentTitle) return section.studentTitle
  return section.title
}
