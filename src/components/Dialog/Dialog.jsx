import { useEffect, useId, useRef } from 'react'
import Icon from '../Icon/Icon'
import './Dialog.css'

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Accessible modal dialog (lecture 16 + IR11):
 *   - role="dialog" + aria-modal, labelled by its title
 *   - focus moves inside when it opens (to `initialFocusRef`, or the first
 *     control) and returns to whatever opened it when it closes
 *   - Tab / Shift+Tab stay inside; Esc and the × button call onClose
 *   - clicking the dimmed backdrop closes it too
 *
 * <Dialog open={open} title="Coffee chat with Rachel" onClose={close}
 *         footer={<Button onClick={close}>Done</Button>}>
 *   …content…
 * </Dialog>
 */
export default function Dialog({
  open,
  title,
  description,
  onClose,
  children,
  footer,
  initialFocusRef,
  size = 'md',
  hideClose = false,
}) {
  const titleId = useId()
  const descriptionId = useId()
  const dialogRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const previouslyFocused = document.activeElement
    const target = initialFocusRef?.current ?? dialogRef.current?.querySelector(FOCUSABLE)
    target?.focus()
    return () => {
      if (previouslyFocused?.isConnected) previouslyFocused.focus()
    }
  }, [open, initialFocusRef])

  if (!open) return null

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onClose?.()
      return
    }
    if (e.key !== 'Tab') return
    const focusable = [...dialogRef.current.querySelectorAll(FOCUSABLE)]
    if (!focusable.length) return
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
    <div
      className="dialog-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div
        ref={dialogRef}
        className={`dialog dialog--${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        onKeyDown={handleKeyDown}
      >
        <div className="dialog__header">
          <h2 id={titleId} className="dialog__title">
            {title}
          </h2>
          {!hideClose && (
            <button type="button" className="dialog__close" onClick={onClose} aria-label="Close">
              <Icon name="close" size={18} />
            </button>
          )}
        </div>
        {description && (
          <p id={descriptionId} className="dialog__description">
            {description}
          </p>
        )}
        {children && <div className="dialog__body">{children}</div>}
        {footer && <div className="dialog__actions">{footer}</div>}
      </div>
    </div>
  )
}
