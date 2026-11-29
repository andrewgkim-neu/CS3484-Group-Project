// F-F6: a failed send shows "Failed to send" with Retry and Delete.
// sendMessage is mocked to fail once, so this lives in its own file.

import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderApp } from '../helpers/renderApp'

vi.mock('../../src/api/conversations', async (importOriginal) => {
  const real = await importOriginal()
  let failNext = true
  return {
    ...real,
    sendMessage: vi.fn(async (input) => {
      if (failNext) {
        failNext = false
        throw new Error('Network error')
      }
      return real.sendMessage(input)
    }),
  }
})

describe('F-F6 Failed sends', () => {
  it('F-F6: a failed send shows "Failed to send" with Retry and Delete', async () => {
    const user = userEvent.setup()
    renderApp('/chat/a1', { as: 's1' })
    const input = await screen.findByRole('textbox', { name: 'Write a message to Maria' })
    await user.type(input, 'Are you free Friday?{Enter}')
    const log = screen.getByRole('log')
    expect(await within(log).findByText('Failed to send')).toBeInTheDocument()
    expect(within(log).getByRole('button', { name: 'Delete' })).toBeInTheDocument()

    await user.click(within(log).getByRole('button', { name: 'Retry' }))
    expect(await within(log).findByText('Are you free Friday?')).toBeInTheDocument()
    expect(within(log).queryByText('Failed to send')).not.toBeInTheDocument()
  })
})
