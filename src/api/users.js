// Users: students and alumni share one table, distinguished by `role`.

import { DEFAULT_SETTINGS, NETWORKING_STATUSES, ROLES } from '../constants'
import { commit, db, delay, requireUser, toPublicUser, ApiError, findUser } from './db'

/**
 * DR5: an alum's networking status must be one of NETWORKING_STATUSES.
 * Shared with completeOnboarding() so both ways of saving a profile check it.
 */
export function assertValidNetworkingStatus(patch) {
  if (
    patch &&
    'networkingStatus' in patch &&
    !NETWORKING_STATUSES.some((s) => s.value === patch.networkingStatus)
  ) {
    throw new ApiError('Choose a valid networking status')
  }
}

/**
 * People who hid their profile stay out of lists, search, and suggestions.
 * Alumni: profileVisibleToStudents (Settings → Privacy, or the profile's
 * Networking section; F-E4, F-I2). Students: settings.profileVisible.
 */
const isListed = (u) =>
  u.role === ROLES.ALUMNI
    ? u.profileVisibleToStudents !== false
    : u.settings?.profileVisible !== false

const includes = (haystack, needle) =>
  String(haystack ?? '')
    .toLowerCase()
    .includes(String(needle ?? '').toLowerCase())

/**
 * A job title in a comparable form: lower case, single spaces, and each word
 * without an -ing or plural -s ending, so "Software Engineering" and
 * "Software Engineers" both become "software engineer".
 */
const roleWords = (text) =>
  String(text ?? '')
    .toLowerCase()
    .split(/[^a-z0-9+#]+/)
    .filter(Boolean)
    .map((word) => (word.length > 4 ? word.replace(/(ing|s)$/, '') : word))
    .join(' ')

export async function getUser(id) {
  await delay()
  const user = findUser(id)
  if (!user) throw new ApiError(`User ${id} not found`, 404)
  return toPublicUser(user)
}

export async function getAlumni() {
  await delay()
  return db()
    .users.filter((u) => u.role === ROLES.ALUMNI && u.onboarded && isListed(u))
    .map(toPublicUser)
}

export async function getStudents() {
  await delay()
  return db()
    .users.filter((u) => u.role === ROLES.STUDENT && u.onboarded && isListed(u))
    .map(toPublicUser)
}

/**
 * Search students (F-D10, for alumni who recruit). Every filter is optional.
 * @param {{ query?: string, major?: string, gradYear?: number|string, skill?: string }} filters
 *   query    – free text matched against name, majors, bio, skills, target companies and roles
 *   major    – the student's major or minor
 *   gradYear – class year, e.g. 2027
 *   skill    – one of the student's skills (partial match)
 */
export async function searchStudents(filters = {}) {
  await delay()
  const { query, major, gradYear, skill } = filters
  return db()
    .users.filter((u) => u.role === ROLES.STUDENT && u.onboarded && isListed(u))
    .filter((u) => !major || u.major === major || u.minor === major)
    .filter((u) => !gradYear || String(u.gradYear) === String(gradYear))
    .filter((u) => !skill || u.skills?.some((s) => includes(s, skill)))
    .filter(
      (u) =>
        !query ||
        [
          `${u.firstName} ${u.lastName}`,
          u.major,
          u.minor,
          u.bio,
          ...(u.skills ?? []),
          ...(u.targetCompanies ?? []),
          ...(u.targetRoles ?? []),
        ].some((field) => includes(field, query)),
    )
    .map(toPublicUser)
}

/**
 * Search alumni. Every filter is optional; empty filters are ignored.
 * @param {{ query?: string, major?: string, secondMajor?: string, company?: string, role?: string, networkingStatus?: string }} filters
 *   query       – free text matched against name, title, company, majors, bio, skills
 *   major       – matches the alum's major or second major (F-D2)
 *   secondMajor – with `major`, only alumni whose degree includes BOTH majors (F-D3)
 *   company     – matches current company or any past company
 *   role        – matches current title or any past title
 */
export async function searchAlumni(filters = {}) {
  await delay()
  const { query, major, secondMajor, networkingStatus } = filters
  // company / role take one string or a list; an alum matching ANY entry passes.
  const toList = (v) => [v].flat().filter(Boolean)
  const companies = toList(filters.company)
  const roles = toList(filters.role)
  const matchesAny = (list, ...fields) => list.some((item) => fields.some((f) => includes(f, item)))
  // Roles match word forms too: "Software Engineering" finds "Senior Software Engineer".
  const matchesAnyRole = (list, ...fields) =>
    list.some((item) => fields.some((f) => roleWords(f).includes(roleWords(item))))
  const majorsOf = (u) => [u.major, u.secondMajor].filter(Boolean)
  return db()
    .users.filter((u) => u.role === ROLES.ALUMNI && u.onboarded && isListed(u))
    .filter((u) => !major || majorsOf(u).includes(major))
    .filter((u) => !major || !secondMajor || majorsOf(u).includes(secondMajor))
    .filter((u) => !networkingStatus || u.networkingStatus === networkingStatus)
    .filter(
      (u) =>
        !companies.length ||
        matchesAny(companies, u.currentCompany, ...(u.jobHistory ?? []).map((j) => j.company)),
    )
    .filter(
      (u) =>
        !roles.length ||
        matchesAnyRole(roles, u.currentTitle, ...(u.jobHistory ?? []).map((j) => j.title)),
    )
    .filter((u) => {
      if (!query) return true
      const fields = [
        `${u.firstName} ${u.lastName}`,
        u.currentTitle,
        u.currentCompany,
        u.major,
        u.secondMajor,
        u.bio,
        ...(u.skills ?? []),
      ]
      return fields.some((f) => includes(f, query))
    })
    .map(toPublicUser)
}

/** Why a non-matching alum is still worth suggesting. */
const OPEN_REASONS = {
  open_to_referrals: 'Open to giving referrals',
  open_to_chat: 'Open to chatting with students',
}

/**
 * Suggested alumni for a student, best first.
 *
 * 1. Matches: alumni who share the student's major, work at a target company,
 *    or have a target role, ranked by how many of those they share.
 * 2. If there are fewer than `limit` matches, the list is topped up with other
 *    alumni who are open to helping (open to referrals first, then open to
 *    chat), so there's always something to browse. "Not available" alumni
 *    are never used to top up.
 *
 * Each result has `matchReasons: string[]` (why it's suggested) and
 * `matched: boolean` (true for real matches, false for top-ups).
 * Alumni the student dismissed ("Not interested") are left out.
 */
export async function getSuggestedAlumni(studentId, limit = 6) {
  await delay()
  const student = requireUser(studentId)
  const targetCompanies = student.targetCompanies ?? []
  const targetRoles = student.targetRoles ?? []
  const dismissed = new Set(student.dismissedSuggestions ?? [])

  const scored = db()
    .users.filter(
      (u) => u.role === ROLES.ALUMNI && u.onboarded && isListed(u) && !dismissed.has(u.id),
    )
    .map((alum) => {
      const matchReasons = []
      if (student.major && alum.major === student.major)
        matchReasons.push(`Also majored in ${alum.major}`)
      const company = targetCompanies.find((c) => includes(alum.currentCompany, c))
      if (company) matchReasons.push(`Works at ${alum.currentCompany}`)
      const role = targetRoles.find((r) => includes(alum.currentTitle, r))
      if (role) matchReasons.push(`Works as ${alum.currentTitle}`)
      return { alum, matchReasons }
    })

  const matches = scored
    .filter((x) => x.matchReasons.length > 0)
    .sort((a, b) => b.matchReasons.length - a.matchReasons.length)
    .map((x) => ({ ...x, matched: true }))

  const statusOrder = Object.keys(OPEN_REASONS)
  const topUps = scored
    .filter((x) => x.matchReasons.length === 0 && OPEN_REASONS[x.alum.networkingStatus])
    .sort(
      (a, b) =>
        statusOrder.indexOf(a.alum.networkingStatus) - statusOrder.indexOf(b.alum.networkingStatus),
    )
    .map(({ alum }) => ({
      alum,
      matchReasons: [OPEN_REASONS[alum.networkingStatus]],
      matched: false,
    }))

  return [...matches, ...topUps]
    .slice(0, limit)
    .map(({ alum, matchReasons, matched }) => ({ ...toPublicUser(alum), matchReasons, matched }))
}

/**
 * Hide an alum from a student's suggestions ("Not interested"). Saved on the
 * student, so it lasts across sessions. Returns the updated list of hidden ids.
 */
export async function dismissSuggestion(studentId, alumniId) {
  await delay()
  const student = requireUser(studentId)
  if (student.role !== ROLES.STUDENT) throw new ApiError('Only students get suggestions', 403)
  requireUser(alumniId)
  const hidden = new Set(student.dismissedSuggestions ?? [])
  hidden.add(alumniId)
  student.dismissedSuggestions = [...hidden]
  commit()
  return [...student.dismissedSuggestions]
}

/** Undo dismissSuggestion: show that alum in suggestions again. */
export async function restoreSuggestion(studentId, alumniId) {
  await delay()
  const student = requireUser(studentId)
  student.dismissedSuggestions = (student.dismissedSuggestions ?? []).filter(
    (id) => id !== alumniId,
  )
  commit()
  return [...student.dismissedSuggestions]
}

/**
 * Update profile fields. id, role, email and password can't be changed here.
 * Returns the updated user.
 */
export async function updateUser(id, patch) {
  await delay()
  const user = requireUser(id)
  assertValidNetworkingStatus(patch)
  // eslint-disable-next-line no-unused-vars
  const { id: _id, role, email, password, ...safe } = patch ?? {}
  Object.assign(user, safe)
  commit()
  return toPublicUser(user)
}

/**
 * Save one or more Settings preferences (F-I2). Merged into user.settings,
 * so callers send only what changed. Returns the user with every setting
 * filled in (defaults for anything never set).
 * @param {string} userId
 * @param {Partial<typeof DEFAULT_SETTINGS>} patch
 */
export async function updateSettings(userId, patch) {
  await delay()
  const user = requireUser(userId)
  const allowed = Object.fromEntries(
    Object.entries(patch ?? {}).filter(([key]) => key in DEFAULT_SETTINGS),
  )
  user.settings = { ...DEFAULT_SETTINGS, ...user.settings, ...allowed }
  commit()
  return toPublicUser(user)
}
