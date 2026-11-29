import { useId } from 'react'
import './Form.css'

/**
 * On/off toggle for settings that apply right away (ARIA "switch" pattern).
 * Space or Enter flips it; it's announced as "<label>, switch, on/off".
 * The label and description sit beside it, and clicking either works too.
 *
 * <Switch label="Show my profile to students" description="…" checked={on} onChange={setOn} />
 */
export default function Switch({ label, description, checked, onChange, disabled }) {
  const id = useId()
  return (
    <div className={`switch-row ${disabled ? 'switch-row--disabled' : ''}`.trim()}>
      <div className="switch-row__text">
        <label id={`${id}-label`} htmlFor={id} className="switch-row__label">
          {label}
        </label>
        {description && (
          <p id={`${id}-desc`} className="switch-row__description">
            {description}
          </p>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        className="switch"
        aria-checked={checked}
        aria-describedby={description ? `${id}-desc` : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        <span className="switch__track" aria-hidden="true">
          <span className="switch__thumb" />
        </span>
        <span className="switch__state" aria-hidden="true">
          {checked ? 'On' : 'Off'}
        </span>
      </button>
    </div>
  )
}
