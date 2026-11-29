import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Button, ConfirmDialog, Dialog } from '../../src/components'

function Harness({ onClose = () => {} }) {
  const [open, setOpen] = useState(false)
  const close = () => {
    setOpen(false)
    onClose()
  }
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <Dialog
        open={open}
        title="Coffee chat details"
        description="Tuesday at noon"
        onClose={close}
        footer={<Button onClick={close}>Done</Button>}
      >
        <input aria-label="Notes" />
      </Dialog>
    </>
  )
}

describe('Dialog (IR11)', () => {
  it('is a labelled modal dialog that moves focus inside when it opens', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Open' }))
    const dialog = screen.getByRole('dialog', { name: 'Coffee chat details' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAccessibleDescription('Tuesday at noon')
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
  })

  it('Esc closes it and focus returns to the button that opened it', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)
    const opener = screen.getByRole('button', { name: 'Open' })
    await user.click(opener)
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
  })

  it('Tab wraps around inside the dialog', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Open' }))
    await user.tab() // Close → Notes
    await user.tab() // Notes → Done
    expect(screen.getByRole('button', { name: 'Done' })).toHaveFocus()
    await user.tab() // wraps to Close
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
  })
})

describe('ConfirmDialog (IR7)', () => {
  it('starts on the safe choice and names the action', async () => {
    const onConfirm = vi.fn()
    render(
      <ConfirmDialog
        open
        title="Delete account?"
        confirmLabel="Delete account"
        onConfirm={onConfirm}
        onCancel={() => {}}
      >
        This can’t be undone.
      </ConfirmDialog>,
    )
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    await userEvent.click(screen.getByRole('button', { name: 'Delete account' }))
    expect(onConfirm).toHaveBeenCalled()
  })
})
