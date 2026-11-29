// App-wide constants. Import from here instead of hard-coding strings in pages.

export const APP_NAME = 'AlumNU'

export const ROLES = {
  STUDENT: 'student',
  ALUMNI: 'alumni',
}

export const NU_EMAIL_DOMAIN = '@northeastern.edu'

// The fake email-verification flow accepts this code for every address.
export const MOCK_VERIFICATION_CODE = '123456'

export const MAJORS = [
  'Biology',
  'Business Administration',
  'Chemical Engineering',
  'Civil Engineering',
  'Computer Engineering',
  'Computer Science',
  'Cybersecurity',
  'Data Science',
  'Design',
  'Economics',
  'Electrical Engineering',
  'Health Science',
  'Mathematics',
  'Mechanical Engineering',
  'Nursing',
  'Physics',
  'Political Science',
  'Psychology',
]

export const NETWORKING_STATUSES = [
  { value: 'open_to_referrals', label: 'Open to referrals', tone: 'success' },
  { value: 'open_to_chat', label: 'Open to chat', tone: 'info' },
  { value: 'not_available', label: 'Not available', tone: 'neutral' },
]

/** Platforms a link can be for. `value` is the key it's saved under in user.links. */
export const LINK_PLATFORMS = [
  { value: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/you' },
  { value: 'github', label: 'GitHub', placeholder: 'https://github.com/you' },
  { value: 'website', label: 'Personal website', placeholder: 'https://you.dev' },
  { value: 'portfolio', label: 'Portfolio', placeholder: 'https://behance.net/you' },
  { value: 'other', label: 'Other', placeholder: 'https://' },
]

/** Degrees for the Education section (onboarding and profile). */
export const DEGREES = ["Bachelor's", "Master's", 'PhD']

export const POST_TYPES = [
  { value: 'referral', label: 'Referral' },
  { value: 'hiring', label: 'Hiring' },
  { value: 'advice', label: 'Advice' },
  { value: 'event', label: 'Event' },
]

export const MESSAGE_TYPES = {
  TEXT: 'text',
  REFERRAL_REQUEST: 'referral_request',
  COFFEE_INVITE: 'coffee_invite',
}

/** pending → accepted | declined (student) or cancelled (alum, or a cancelled meeting) */
export const INVITE_STATUSES = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  DECLINED: 'declined',
  CANCELLED: 'cancelled',
}

/** Coffee chat lengths alumni can pick, in minutes. */
export const COFFEE_DURATIONS = [15, 30, 45, 60]

export const REFERRAL_STATUSES = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  DECLINED: 'declined',
}

export function networkingStatusLabel(value) {
  return NETWORKING_STATUSES.find((s) => s.value === value)?.label ?? value
}
