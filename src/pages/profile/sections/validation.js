// Field validation for the profile editor. Each function returns an error
// message string, or '' when the value is fine. Pure, so they're unit tested
// directly (tests/unit/profile.test.js).

export const MAX_RESUME_BYTES = 5 * 1024 * 1024

export function required(value, label) {
  return String(value ?? '').trim() ? '' : `${label} is required`
}

export function gradYear(value) {
  const text = String(value ?? '').trim()
  if (!text) return 'Graduation year is required'
  const year = Number(text)
  if (!/^\d{4}$/.test(text) || year < 1950 || year > 2035) {
    return 'Enter a 4-digit year between 1950 and 2035'
  }
  return ''
}

/** Optional link: empty is fine, otherwise it must be a full http(s) URL. */
export function url(value) {
  const text = String(value ?? '').trim()
  if (!text) return ''
  return /^https?:\/\/\S+\.\S+/i.test(text)
    ? ''
    : 'Enter a full link, like https://linkedin.com/in/you'
}

/** End month can't come before the start month ("YYYY-MM" strings compare correctly). */
export function dateOrder(start, end) {
  return start && end && end < start ? 'End date must be after the start date' : ''
}

/** Resume uploads: PDF only, 5 MB max. `file` is a File (or { name, size }). */
export function resumeFile(file) {
  if (!file) return ''
  if (!/\.pdf$/i.test(file.name ?? '')) return 'Upload your resume as a PDF'
  if (file.size > MAX_RESUME_BYTES) return 'Resume must be 5 MB or smaller'
  return ''
}

/** Drop empty messages so `Object.keys(errors).length` means "has errors". */
export function compactErrors(errors) {
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message))
}
