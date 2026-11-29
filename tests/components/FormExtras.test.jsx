import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { ChoiceCards, PasswordField, Stepper } from '../../src/components'

function PasswordHarness() {
  const [value, setValue] = useState('')
  return (
    <PasswordField
      label="Password"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      autoComplete="new-password"
      showRules
    />
  )
}

describe('PasswordField', () => {
  it('Show/Hide toggles whether the password is visible', async () => {
    const user = userEvent.setup()
    render(<PasswordHarness />)
    const input = screen.getByLabelText('Password')
    expect(input).toHaveAttribute('type', 'password')
    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(input).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('F-A6: the rule checklist updates as you type and is read with the input', async () => {
    const user = userEvent.setup()
    render(<PasswordHarness />)
    const rules = screen.getByRole('list', { name: 'Password requirements' })
    expect(rules).toHaveTextContent('At least 8 characters (not yet)')
    await user.type(screen.getByLabelText('Password'), 'longenough!')
    expect(rules).toHaveTextContent('At least 8 characters (done)')
    expect(rules).toHaveTextContent('special character (like ! ? # $) (done)')
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(/At least 8 characters/)
  })
})

describe('ChoiceCards', () => {
  it('is a radio group: one choice, keyboard and label accessible', async () => {
    const user = userEvent.setup()
    function Harness() {
      const [role, setRole] = useState('')
      return (
        <ChoiceCards
          legend="Are you a…"
          name="role"
          value={role}
          onChange={setRole}
          options={[
            { value: 'student', label: 'Student' },
            { value: 'alumni', label: 'Alumni' },
          ]}
        />
      )
    }
    render(<Harness />)
    expect(screen.getByRole('group', { name: 'Are you a…' })).toBeInTheDocument()
    await user.click(screen.getByText('Alumni'))
    expect(screen.getByRole('radio', { name: /Alumni/ })).toBeChecked()
    expect(screen.getByRole('radio', { name: /Student/ })).not.toBeChecked()
  })
})

describe('Stepper', () => {
  it('shows the count, marks the current step, and labels finished ones', () => {
    render(<Stepper steps={['One', 'Two', 'Three']} current={1} />)
    expect(screen.getByText('Step 2 of 3')).toBeInTheDocument()
    expect(screen.getByText('Two').closest('li')).toHaveAttribute('aria-current', 'step')
    expect(screen.getByText(/One/).closest('li')).toHaveTextContent('One (completed)')
  })
})
