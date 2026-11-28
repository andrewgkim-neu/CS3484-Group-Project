import { useEffect, useId, useRef } from 'react'
import { Button } from '../../../components'

/**
 * Accessible confirmation dialog (IR7, IR11):
 *   - focus moves into the dialog (to the safe choice) when it opens
 *   - Tab / Shift+Tab stay inside it, Esc cancels
 *   - focus goes back to whatever was focused before, when it closes
 *
 * <ConfirmDialog open={asking} title="Discard changes?" confirmLabel="Discard"
 *                cancelLabel="Keep editing" onConfirm={…} onCancel={…}>
 *   Your edits to Education haven't been saved.
 * </ConfirmDialog>
 *
 * No shared dialog exists yet; Christina's "Cancel chat?" (F-H3) could reuse
 * this if it moves to src/components.
 */
export default function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  danger = true,
}) {
  const titleId = useId()
  const bodyId = useId()
  const dialogRef = useRef(null)
  const cancelRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const previouslyFocused = document.activeElement
    cancelRef.current?.focus()
    return () => {
      if (previouslyFocused?.isConnected) previouslyFocused.focus()
    }
  }, [open])

  if (!open) return null

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onCancel()
      return
    }
    if (e.key !== 'Tab') return
    const focusable = dialogRef.current.querySelectorAll(
      'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    )
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  return (
    <div className="dialog-backdrop">
      <div
        ref={dialogRef}
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={children ? bodyId : undefined}
        onKeyDown={handleKeyDown}
      >
        <h2 id={titleId} className="dialog__title">
          {title}
        </h2>
        {children && (
          <p id={bodyId} className="text-muted">
            {children}
          </p>
        )}
        <div className="dialog__actions">
          <Button ref={cancelRef} variant="secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
