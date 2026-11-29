import { useRef } from 'react'
import Button from '../Button/Button'
import Dialog from './Dialog'

/**
 * "Are you sure?" dialog for destructive or hard-to-undo actions (IR7).
 * Focus starts on the safe choice; the confirm button names the action
 * ("Delete account", not "OK").
 *
 * <ConfirmDialog open={asking} title="Discard changes?" confirmLabel="Discard"
 *                cancelLabel="Keep editing" onConfirm={…} onCancel={…}>
 *   Your edits to Education haven't been saved.
 * </ConfirmDialog>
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
  busy = false,
}) {
  const cancelRef = useRef(null)
  return (
    <Dialog
      open={open}
      title={title}
      description={children}
      onClose={onCancel}
      initialFocusRef={cancelRef}
      size="sm"
      hideClose
      footer={
        <>
          <Button ref={cancelRef} variant="secondary" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    />
  )
}
