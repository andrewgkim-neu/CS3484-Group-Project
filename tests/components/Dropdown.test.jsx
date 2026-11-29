import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Dropdown } from '../../src/components'

const MAJORS = ['Biology', 'Computer Science', 'Cybersecurity', 'Data Science']

/** A controlled Dropdown, the way pages use it. */
function Harness({ onChange = () => {}, initial = '' }) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <Dropdown
        label="Major"
        options={MAJORS}
        placeholder="Any major"
        value={value}
        onChange={(v) => {
          setValue(v)
          onChange(v)
        }}
      />
      <button type="button">Outside</button>
    </>
  )
}

const combobox = () => screen.getByRole('combobox', { name: 'Major' })

describe('Dropdown', () => {
  it('IR3: is reachable by its label and shows the placeholder', () => {
    render(<Harness />)
    expect(screen.getByLabelText('Major')).toBe(combobox())
    expect(combobox()).toHaveTextContent('Any major')
    expect(combobox()).toHaveAttribute('aria-expanded', 'false')
  })

  it('opens on click and picks an option', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await user.click(combobox())
    expect(combobox()).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByRole('option')).toHaveLength(MAJORS.length + 1) // + placeholder
    await user.click(screen.getByRole('option', { name: 'Data Science' }))
    expect(onChange).toHaveBeenCalledWith('Data Science')
    expect(combobox()).toHaveTextContent('Data Science')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('marks the chosen option as selected', async () => {
    const user = userEvent.setup()
    render(<Harness initial="Biology" />)
    await user.click(combobox())
    expect(screen.getByRole('option', { name: 'Biology' })).toHaveAttribute('aria-selected', 'true')
  })

  it('IR2: works with the keyboard (arrows, Enter, Home/End)', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    combobox().focus()
    await user.keyboard('{ArrowDown}') // opens on the placeholder
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    expect(combobox()).toHaveTextContent('Computer Science')

    await user.keyboard('{ArrowDown}{End}{Enter}')
    expect(combobox()).toHaveTextContent('Data Science')
    await user.keyboard('{ArrowDown}{Home}{Enter}')
    expect(combobox()).toHaveTextContent('Any major')
    expect(combobox()).toHaveFocus()
  })

  it('points aria-activedescendant at the highlighted option', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    combobox().focus()
    await user.keyboard('{ArrowDown}{ArrowDown}')
    const active = document.getElementById(combobox().getAttribute('aria-activedescendant'))
    expect(active).toHaveTextContent('Biology')
  })

  it('typing a letter jumps to the next matching option', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    combobox().focus()
    await user.keyboard('c')
    await user.keyboard('{Enter}')
    expect(combobox()).toHaveTextContent('Computer Science')
  })

  it('Esc closes without changing the value', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await user.click(combobox())
    await user.keyboard('{ArrowDown}{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('clicking outside closes it', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(combobox())
    await user.click(screen.getByRole('button', { name: 'Outside' }))
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('IR6: shows an error linked to the control', () => {
    render(
      <Dropdown
        label="Major"
        options={MAJORS}
        value=""
        onChange={() => {}}
        error="Major is required"
        required
      />,
    )
    expect(combobox()).toHaveAttribute('aria-invalid', 'true')
    expect(combobox()).toHaveAttribute('aria-required', 'true')
    expect(combobox()).toHaveAccessibleDescription('Major is required')
  })
})
