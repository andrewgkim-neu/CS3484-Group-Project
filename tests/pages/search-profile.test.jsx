// Lok Ye: profiles. (Search tests live in search.test.jsx.)
// Each describe/it name starts with its requirement ID from docs/REQUIREMENTS.md.
// Replace each it.todo with a real test as you build the page. See auth.test.jsx
// for an example.

import { describe, it } from 'vitest'

describe('F-E1–F-E5 Profile page', () => {
  it.todo(
    'F-E1: student viewing an alum sees Send Message with its description, and no Schedule button',
  )
  it.todo('F-E2: Send Message opens /chat/:alumId')
  it.todo(
    'F-E3: alum viewing a student sees Schedule Coffee Chat, which opens /schedule/:studentId',
  )
  it.todo('F-E4: a hidden alum profile shows "This alum has made their profile private"')
  it.todo('F-E5: an unknown id shows "We couldn\'t find that profile" with a link to Search')
})

describe('F-E6–F-E11 My profile and editing', () => {
  it.todo('F-E6: every section on /me has a visible text "Edit <Section>" button')
  it.todo('F-E7: View/Edit Profile in the menu and Edit Profile Here in Settings both open /me')
  it.todo('F-E8: Save shows the new values and "Saved", and the change persists after reload')
  it.todo('F-E9: saving with an empty required field shows the error and keeps other edits')
  it.todo('F-E10: Cancel with unsaved changes asks "Discard changes?"')
  it.todo('F-E11: a saved name change updates the nav bar without a reload')
})
