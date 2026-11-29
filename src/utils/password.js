// Password rules, shared by the API (which enforces them) and the forms
// (which show them as a live checklist), so the two can never disagree.
// Requirement F-A6 / Diagram 1 "Account Error".

export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (pw) => pw.length >= 8 },
  {
    id: 'special',
    label: 'At least one special character (like ! ? # $)',
    test: (pw) => /[^A-Za-z0-9\s]/.test(pw),
  },
]

/** The rules a password breaks (empty array = valid). */
export function passwordProblems(password = '') {
  return PASSWORD_RULES.filter((rule) => !rule.test(password))
}

/** One sentence describing what's wrong, or '' if the password is fine. */
export function passwordError(password = '') {
  const problems = passwordProblems(password)
  if (!problems.length) return ''
  return `Password needs ${problems.map((p) => p.label.toLowerCase()).join(' and ')}`
}
