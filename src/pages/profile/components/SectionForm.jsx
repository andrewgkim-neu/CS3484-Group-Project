import { useEffect, useRef } from 'react'
import { Button } from '../../../components'

/**
 * Wraps a section's edit fields with Save / Cancel (the "Edit Overlay" state in
 * Diagram 3). Native browser validation is off (noValidate) so our own,
 * clearer error messages show next to each field instead (F-E9, IR6).
 *
 * Focus: moves to the first field when the form opens, and to the first
 * invalid field after a failed save.
 */
export default function SectionForm({ title, errors, saving, onSave, onCancel, children }) {
  const formRef = useRef(null)

  useEffect(() => {
    formRef.current?.querySelector('input, select, textarea')?.focus()
  }, [])

  // Only jump to the first invalid field right after a Save attempt, not on
  // every keystroke while errors are still showing.
  const focusInvalidAfterSave = useRef(false)
  useEffect(() => {
    if (!focusInvalidAfterSave.current || !Object.keys(errors).length) return
    focusInvalidAfterSave.current = false
    formRef.current?.querySelector('[aria-invalid="true"]')?.focus()
  }, [errors])

  return (
    <form
      ref={formRef}
      className="section-form"
      noValidate
      aria-label={`Edit ${title}`}
      onSubmit={(e) => {
        e.preventDefault()
        focusInvalidAfterSave.current = true
        onSave()
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onCancel()
      }}
    >
      {children}
      {errors._form && (
        <p className="field__error" role="alert">
          {errors._form}
        </p>
      )}
      <div className="section-form__actions">
        <Button type="submit" loading={saving}>
          Save
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
