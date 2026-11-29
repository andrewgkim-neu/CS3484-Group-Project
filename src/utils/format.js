// Small display helpers shared across pages.

import { ROLES } from '../constants'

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
  })
}

/** "9:00 AM" */
export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

/** "just now", "5m ago", "3h ago", "2d ago", or a date for older items. */
export function timeAgo(iso) {
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000)
  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  if (seconds < 7 * 86400) return `${Math.floor(seconds / 86400)}d ago`
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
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
  const x = new Date(a)
  const y = new Date(b)
  return (
    x.getFullYear() === y.getFullYear() &&
    x.getMonth() === y.getMonth() &&
    x.getDate() === y.getDate()
  )
}

/** "Today", "Yesterday", or "Monday, November 17" (chat day dividers). */
export function formatDayHeading(iso, today = new Date()) {
  if (isSameDay(iso, today)) return 'Today'
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  if (isSameDay(iso, yesterday)) return 'Yesterday'
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    ...(new Date(iso).getFullYear() !== today.getFullYear() && { year: 'numeric' }),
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

/** A Date → "YYYY-MM-DD" in the viewer's time zone (for <input type="date">). */
export function toDateInputValue(date) {
  const d = new Date(date)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
