// Display helpers for profile pages. Pure functions, unit tested in
// tests/unit/profile.test.js.

/** "2022-03" → "Mar 2022". Returns '' for empty or malformed input. */
export function formatMonth(yyyyMm) {
  const match = /^(\d{4})-(\d{2})$/.exec(yyyyMm ?? '')
  if (!match) return ''
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1))
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
}

/** ("2022-03", null) → "Mar 2022 – Present" */
export function formatMonthRange(start, end) {
  const from = formatMonth(start)
  const to = end ? formatMonth(end) : 'Present'
  return from ? `${from} – ${to}` : ''
}

/** "Computer Science + Business Administration" for combined majors. */
export function majorsLabel(user) {
  return [user?.major, user?.secondMajor].filter(Boolean).join(' + ')
}

/** Alumni can hide their profile from students (F-E4). Visible unless turned off. */
export function isVisibleToStudents(user) {
  return user?.profileVisibleToStudents !== false
}

/** The work-history field differs by role in the data model. */
export function workHistoryKey(role) {
  return role === 'alumni' ? 'jobHistory' : 'workHistory'
}
