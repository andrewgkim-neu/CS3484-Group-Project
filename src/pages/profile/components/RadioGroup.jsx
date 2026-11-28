import { useId } from 'react'

/**
 * Single-choice list with a visible description under each option (F-B6, TF3).
 * There's no shared radio component yet; if Aidan's onboarding needs one too,
 * this can move to src/components/Form.
 *
 * <RadioGroup legend="Networking status" name="status" value={v} onChange={setV}
 *             options={[{ value, label, description }]} error={errors.status} required />
 */
export default function RadioGroup({ legend, name, options, value, onChange, error, required }) {
  const id = useId()
  const errorId = error ? `${id}-error` : undefined
  return (
    <fieldset
      className={`radio-group ${error ? 'field--error' : ''}`.trim()}
      aria-describedby={errorId}
    >
      <legend className="field__label">
        {legend}
        {required && (
          <span className="field__required" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </legend>
      {options.map((option) => {
        const optionId = `${id}-${option.value}`
        return (
          <div key={option.value} className="radio-group__option">
            <input
              type="radio"
              id={optionId}
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              aria-describedby={option.description ? `${optionId}-desc` : undefined}
            />
            <label htmlFor={optionId}>
              <span className="radio-group__label">{option.label}</span>
              {option.description && (
                <span id={`${optionId}-desc`} className="radio-group__description">
                  {option.description}
                </span>
              )}
            </label>
          </div>
        )
      })}
      {error && (
        <p id={errorId} className="field__error" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  )
}
