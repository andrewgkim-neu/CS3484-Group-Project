import { useId } from 'react'
import Icon from '../Icon/Icon'

/**
 * Large, single-choice cards (Diagram 1 "Create Account: Are you an… Alumni /
 * Student"). Built on real radio inputs, so arrow keys, screen readers, and
 * form semantics all work; each card is the whole input's click target
 * (Fitts' law: big targets are faster to hit).
 *
 * <ChoiceCards legend="Are you a…" name="role" value={role} onChange={setRole}
 *              options={[{ value: 'student', label: 'Student', description: '…', icon: 'student' }]} />
 */
export default function ChoiceCards({ legend, name, options, value, onChange, error }) {
  const id = useId()
  const errorId = error ? `${id}-error` : undefined
  return (
    <fieldset className="choice-cards" aria-describedby={errorId}>
      <legend className="choice-cards__legend">{legend}</legend>
      <div className="choice-cards__options">
        {options.map((option) => {
          const optionId = `${id}-${option.value}`
          const checked = value === option.value
          return (
            <label
              key={option.value}
              htmlFor={optionId}
              className={`choice-card ${checked ? 'choice-card--checked' : ''}`.trim()}
            >
              <input
                id={optionId}
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="choice-card__input"
              />
              {option.icon && (
                <span className="choice-card__icon">
                  <Icon name={option.icon} size={28} />
                </span>
              )}
              <span className="choice-card__label">{option.label}</span>
              {option.description && (
                <span className="choice-card__description">{option.description}</span>
              )}
              <span className="choice-card__check" aria-hidden="true">
                <Icon name="check" size={16} />
              </span>
            </label>
          )
        })}
      </div>
      {error && (
        <p id={errorId} className="field__error" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  )
}
