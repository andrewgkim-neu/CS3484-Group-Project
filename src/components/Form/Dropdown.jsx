import { useEffect, useId, useRef, useState } from 'react'
import Field from './Field'

/**
 * Custom dropdown that matches the app's styling (the native <select> list
 * can't be styled). Same props as Select, except onChange gets the VALUE:
 *
 * <Dropdown label="Major" options={MAJORS} placeholder="Any major"
 *           value={major} onChange={setMajor} />
 *
 * `options` can be strings or { value, label } objects. `placeholder` adds a
 * first option with value '' (e.g. "Any major") so the choice can be cleared.
 *
 * Accessibility follows the ARIA "select-only combobox" pattern:
 *   - announced as a combobox with its label, current value, and expanded state
 *   - ↓/↑ open the list and move through options, Home/End jump to the ends
 *   - Enter/Space choose, Esc closes without changing, Tab closes
 *   - typing letters jumps to the first option starting with them
 */
export default function Dropdown({
  label,
  hint,
  error,
  required,
  hideLabel,
  className,
  options = [],
  placeholder,
  value = '',
  onChange,
  disabled,
}) {
  const normalized = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o))
  const items =
    placeholder !== undefined
      ? [{ value: '', label: placeholder, isPlaceholder: true }, ...normalized]
      : normalized

  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const listId = useId()
  const rootRef = useRef(null)
  const listRef = useRef(null)
  const typed = useRef({ text: '', at: 0 })

  const selectedIndex = items.findIndex((item) => item.value === value)
  const selected = items[selectedIndex]

  const openList = (index = Math.max(selectedIndex, 0)) => {
    setActive(index)
    setOpen(true)
  }
  const choose = (index) => {
    const item = items[index]
    if (item && item.value !== value) onChange?.(item.value)
    setOpen(false)
  }

  // Close when clicking anywhere outside.
  useEffect(() => {
    if (!open) return undefined
    const handlePointerDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [open])

  // Keep the highlighted option scrolled into view.
  useEffect(() => {
    if (!open) return
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView?.({
      block: 'nearest',
    })
  }, [open, active])

  /** Type-to-jump: letters typed within half a second build up a search. */
  const jumpTo = (char) => {
    const now = performance.now()
    const buffer = now - typed.current.at < 500 ? typed.current.text + char : char
    typed.current = { text: buffer, at: now }
    const start = open ? active : Math.max(selectedIndex, 0)
    // One letter (or the same letter repeated) cycles to the NEXT option that
    // starts with it; a longer word searches from the current option onward.
    const repeating = [...buffer].every((c) => c === buffer[0])
    const query = (repeating ? buffer[0] : buffer).toLowerCase()
    const offset = repeating ? 1 : 0
    for (let n = 0; n < items.length; n++) {
      const i = (start + offset + n) % items.length
      if (items[i].label.toLowerCase().startsWith(query)) {
        openList(i)
        return
      }
    }
  }

  const handleKeyDown = (e) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        if (open) setActive((i) => Math.min(i + 1, items.length - 1))
        else openList()
        break
      case 'ArrowUp':
        e.preventDefault()
        if (open) setActive((i) => Math.max(i - 1, 0))
        else openList()
        break
      case 'Home':
      case 'End':
        if (open) {
          e.preventDefault()
          setActive(e.key === 'Home' ? 0 : items.length - 1)
        }
        break
      case 'Enter':
      case ' ':
        e.preventDefault()
        if (open) choose(active)
        else openList()
        break
      case 'Escape':
        if (open) {
          // Don't let Esc also cancel a surrounding form or dialog.
          e.preventDefault()
          e.stopPropagation()
          setOpen(false)
        }
        break
      case 'Tab':
        setOpen(false)
        break
      default:
        if (e.key.length === 1 && /\S/.test(e.key) && !e.metaKey && !e.ctrlKey) jumpTo(e.key)
    }
  }

  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={required}
      hideLabel={hideLabel}
      className={className}
    >
      {({ required: isRequired, ...fieldProps }) => (
        <div className={`dropdown ${open ? 'dropdown--open' : ''}`.trim()} ref={rootRef}>
          <button
            type="button"
            className="input dropdown__button"
            {...fieldProps}
            role="combobox"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={listId}
            aria-required={isRequired || undefined}
            aria-activedescendant={open ? `${listId}-${active}` : undefined}
            disabled={disabled}
            onClick={() => (open ? setOpen(false) : openList())}
            onKeyDown={handleKeyDown}
          >
            <span
              className={`dropdown__value ${
                !selected || selected.isPlaceholder ? 'dropdown__value--placeholder' : ''
              }`.trim()}
            >
              {selected?.label ?? placeholder ?? 'Choose…'}
            </span>
            <svg className="dropdown__chevron" viewBox="0 0 20 20" aria-hidden="true">
              <path
                d="M5.5 7.5 10 12l4.5-4.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              />
            </svg>
          </button>

          {open && (
            <ul
              id={listId}
              ref={listRef}
              role="listbox"
              aria-label={label}
              className="dropdown__list"
            >
              {items.map((item, index) => {
                const isSelected = item.value === value
                return (
                  <li
                    key={item.value || '__placeholder'}
                    id={`${listId}-${index}`}
                    data-index={index}
                    role="option"
                    aria-selected={isSelected}
                    className={[
                      'dropdown__option',
                      index === active && 'dropdown__option--active',
                      isSelected && 'dropdown__option--selected',
                      item.isPlaceholder && 'dropdown__option--placeholder',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onMouseEnter={() => setActive(index)}
                    // Keep focus on the button so keyboard use keeps working.
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(index)}
                  >
                    <span>{item.label}</span>
                    {isSelected && (
                      <svg className="dropdown__check" viewBox="0 0 20 20" aria-hidden="true">
                        <path
                          d="m5 10.5 3.2 3L15 6.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        />
                      </svg>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </Field>
  )
}
