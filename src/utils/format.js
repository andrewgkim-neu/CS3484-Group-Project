// Small display helpers shared across pages.

import { ROLES } from '../constants'

// The time zone times are shown in (Settings → Time zone, F-I2). Undefined
// means "this device's time zone". Set by SessionContext from user.settings.
let displayTimeZone

export function setDisplayTimeZone(timeZone) {
  displayTimeZone = timeZone || undefined
}
export function getDisplayTimeZone() {
  return displayTimeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
}
const tz = () => (displayTimeZone ? { timeZone: displayTimeZone } : {})

export function fullName(user) {
  return user ? `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() : ''
}

/** "Senior SWE at Google" for alumni, "Computer Science · Class of 2027" for students. */
export function userHeadline(user) {
  if (!user) return ''
  if (user.role === ROLES.ALUMNI) {
    return [user.currentTitle, user.currentCompany].filter(Boolean).join(' at ')
  }
  return [user.major, user.gradYear && `Class of ${user.gradYear}`].filter(Boolean).join(' · ')
}

/** "Mon, Nov 24, 9:00 AM" in the viewer's time zone. */
export function formatDateTime(iso) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    ...tz(),
  })
}

/** "9:00 AM" */
export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    ...tz(),
  })
}

/** "just now", "5m ago", "3h ago", "2d ago", or a date for older items. */
export function timeAgo(iso) {
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000)
  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  if (seconds < 7 * 86400) return `${Math.floor(seconds / 86400)}d ago`
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...tz() })
}

/**
 * A calendar date with no time ("2026-12-15") → "Dec 15" (or "Dec 15, 2026"
 * with { year: true }). Read as UTC so it never shifts a day in other time zones.
 */
export function formatPlainDate(yyyyMmDd, { year = false } = {}) {
  const [y, m, d] = String(yyyyMmDd).split('-').map(Number)
  if (!y || !m || !d) return ''
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(year && { year: 'numeric' }),
    timeZone: 'UTC',
  })
}

/** Whole days from today until a "YYYY-MM-DD" date (0 = today, negative = past). */
export function daysUntil(yyyyMmDd, today = new Date()) {
  const [y, m, d] = String(yyyyMmDd).split('-').map(Number)
  const target = Date.UTC(y, m - 1, d)
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((target - start) / 86_400_000)
}

/** True if two dates fall on the same day in the viewer's time zone. */
export function isSameDay(a, b) {
  return toDateInputValue(a) === toDateInputValue(b)
}

/** "Today", "Yesterday", or "Monday, November 17" (chat day dividers). */
export function formatDayHeading(iso, today = new Date()) {
  if (isSameDay(iso, today)) return 'Today'
  if (isSameDay(iso, new Date(new Date(today).getTime() - 86_400_000))) return 'Yesterday'
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    ...(toDateInputValue(iso).slice(0, 4) !== toDateInputValue(today).slice(0, 4) && {
      year: 'numeric',
    }),
    ...tz(),
  })
}

/** "Tue, Dec 9, 12:00 PM – 12:30 PM" */
export function formatTimeRange(startIso, endIso) {
  return `${formatDateTime(startIso)} – ${formatTime(endIso)}`
}

/** 30 → "30 minutes", 60 → "1 hour" */
export function formatDuration(minutes) {
  if (minutes === 60) return '1 hour'
  return `${minutes} minutes`
}

/** A date → "YYYY-MM-DD" in the viewer's time zone (for <input type="date">). */
export function toDateInputValue(date) {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    ...tz(),
  }).format(new Date(date))
}

/**
 * A wall-clock date and time in the viewer's time zone ("2026-11-25",
 * "10:00") → the real moment, as a Date. Used when an alum picks a time.
 */
export function fromDateAndTime(yyyyMmDd, hhMm) {
  if (!displayTimeZone) return new Date(`${yyyyMmDd}T${hhMm}`)
  const [y, mo, d] = yyyyMmDd.split('-').map(Number)
  const [h, mi] = hhMm.split(':').map(Number)
  const asUtc = Date.UTC(y, mo - 1, d, h, mi)
  // How far the zone is from UTC at a moment (handles daylight saving).
  const offsetAt = (ms) => {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', {
        timeZone: displayTimeZone,
        hourCycle: 'h23',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
      })
        .formatToParts(new Date(ms))
        .map((p) => [p.type, Number(p.value)]),
    )
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) - ms
  }
  const guess = asUtc - offsetAt(asUtc)
  return new Date(asUtc - offsetAt(guess))
}
