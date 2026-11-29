import { useId } from 'react'
import './Form.css'

/**
 * A row of joined buttons for picking one of a few short options, e.g. a
 * coffee chat's length. Built on real radio inputs in a fieldset, so it's
 * announced as a radio group with its legend, ←/→ move the choice, and it
 * works with no extra ARIA.
 *
 * <SegmentedControl label="Length" value={30} onChange={setLength}
 *   options={[{ value: 15, label: '15 min' }, { value: 30, label: '30 min' }]} />
 */
export default function SegmentedControl({ label, hint, options, value, onChange, name }) {
  const id = useId()
  const groupName = name ?? id
  return (
    <fieldset className="segmented" aria-describedby={hint ? `${id}-hint` : undefined}>
      <legend className="field__label">{label}</legend>
      {hint && (
        <p id={`${id}-hint`} className="field__hint">
          {hint}
        </p>
      )}
      <div className="segmented__options">
        {options.map((o) => {
          const checked = o.value === value
          return (
            <label
              key={o.value}
              className={`segmented__option ${checked ? 'segmented__option--checked' : ''}`.trim()}
            >
              <input
                type="radio"
                className="segmented__input"
                name={groupName}
                value={o.value}
                checked={checked}
                onChange={() => onChange(o.value)}
              />
              {o.label}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
