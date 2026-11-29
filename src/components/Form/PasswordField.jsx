import { useId, useState } from 'react'
import { PASSWORD_RULES } from '../../utils/password'
import Icon from '../Icon/Icon'
import Field from './Field'

/**
 * Password input with a Show/Hide toggle and (optionally) a live checklist of
 * the password rules, so people see what's needed before they submit (F-A6,
 * lecture 16: "make errors easy to understand ... and correct at no cost").
 *
 * <PasswordField label="Password" value={pw} onChange={(e) => setPw(e.target.value)}
 *                autoComplete="new-password" showRules error={errors.password} required />
 */
export default function PasswordField({
  label,
  hint,
  error,
  required,
  className,
  showRules = false,
  value = '',
  autoComplete = 'current-password',
  ...inputProps
}) {
  const [visible, setVisible] = useState(false)
  const rulesId = useId()

  return (
    <div className={`password-field ${className ?? ''}`.trim()}>
      <Field label={label} hint={hint} error={error} required={required}>
        {(fieldProps) => (
          <div className="password-field__row">
            <input
              className="input password-field__input"
              {...fieldProps}
              aria-describedby={
                [fieldProps['aria-describedby'], showRules && rulesId].filter(Boolean).join(' ') ||
                undefined
              }
              type={visible ? 'text' : 'password'}
              value={value}
              autoComplete={autoComplete}
              {...inputProps}
            />
            <button
              type="button"
              className="password-field__toggle"
              onClick={() => setVisible((v) => !v)}
              aria-pressed={visible}
              aria-label={visible ? 'Hide password' : 'Show password'}
            >
              <Icon name={visible ? 'eyeOff' : 'eye'} size={18} />
            </button>
          </div>
        )}
      </Field>
      {showRules && (
        <ul id={rulesId} className="password-rules" aria-label="Password requirements">
          {PASSWORD_RULES.map((rule) => {
            const met = rule.test(value)
            return (
              <li
                key={rule.id}
                className={`password-rules__item ${met ? 'password-rules__item--met' : ''}`.trim()}
              >
                <Icon name={met ? 'check' : 'close'} size={14} />
                {rule.label}
                <span className="visually-hidden">{met ? ' (done)' : ' (not yet)'}</span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
