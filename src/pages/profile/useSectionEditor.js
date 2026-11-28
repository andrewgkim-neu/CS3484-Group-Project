import { useCallback, useState } from 'react'
import { updateUser } from '../../api'
import { useSession } from '../../context/SessionContext'

/**
 * State for editing one profile section at a time on My Profile.
 *
 *   const editor = useSectionEditor(user)
 *   editor.start(section)        open a section's form with its current values
 *   editor.change({ bio: '…' })  update the draft
 *   editor.save()                validate → save → back to view mode with "Saved"
 *   editor.requestCancel()       close; asks "Discard changes?" first if edited
 *
 * Requirements: F-E8 (save + persist), F-E9 (errors keep your edits),
 * F-E10 (discard confirmation), F-E11 (nav bar updates, via refreshUser).
 */
export function useSectionEditor(user) {
  const { refreshUser } = useSession()
  const [editing, setEditing] = useState(null) // { section, initial, draft, errors }
  const [saving, setSaving] = useState(false)
  const [savedId, setSavedId] = useState(null)
  const [confirmingDiscard, setConfirmingDiscard] = useState(false)

  const start = useCallback(
    (section) => {
      const initial = section.pick(user)
      setEditing({ section, initial, draft: structuredClone(initial), errors: {} })
      setSavedId(null)
    },
    [user],
  )

  const change = useCallback((patch) => {
    setEditing((current) => {
      if (!current) return current
      // Clear errors for the fields being changed (including nested ones like
      // "entries.0.company" when `entries` changes); keep the rest until next save.
      const changed = Object.keys(patch)
      const errors = Object.fromEntries(
        Object.entries(current.errors).filter(
          ([key]) => !changed.some((field) => key === field || key.startsWith(`${field}.`)),
        ),
      )
      return { ...current, draft: { ...current.draft, ...patch }, errors }
    })
  }, [])

  const isDirty = editing
    ? JSON.stringify(editing.draft) !== JSON.stringify(editing.initial)
    : false

  const close = useCallback(() => {
    setEditing(null)
    setConfirmingDiscard(false)
  }, [])

  const save = useCallback(async () => {
    if (!editing) return
    const { section, draft } = editing
    const errors = section.validate(draft)
    if (Object.keys(errors).length) {
      setEditing((current) => ({ ...current, errors }))
      return
    }
    setSaving(true)
    try {
      await updateUser(user.id, section.toPatch(draft, user))
      await refreshUser() // so the page and nav bar show the new values right away
      setEditing(null)
      setSavedId(section.id)
    } catch (err) {
      setEditing((current) => ({ ...current, errors: { _form: err.message } }))
    } finally {
      setSaving(false)
    }
  }, [editing, user, refreshUser])

  const requestCancel = useCallback(() => {
    if (isDirty) setConfirmingDiscard(true)
    else close()
  }, [isDirty, close])

  return {
    editingId: editing?.section.id ?? null,
    draft: editing?.draft,
    errors: editing?.errors ?? {},
    isDirty,
    saving,
    savedId,
    confirmingDiscard,
    start,
    change,
    save,
    requestCancel,
    discard: close,
    keepEditing: () => setConfirmingDiscard(false),
  }
}
