import Icon from '../Icon/Icon'
import './Stepper.css'

/**
 * Progress through a multi-step flow (onboarding, Diagram 1). Shows every
 * step, which ones are done, and which one you're on, so people always know
 * where they are and how much is left (Norman's gulf of evaluation, lecture 6).
 *
 * <Stepper steps={['Personal Info', 'Education', 'Portfolio & Skills']} current={1} />
 */
export default function Stepper({ steps, current, label = 'Progress' }) {
  return (
    <nav className="stepper" aria-label={label}>
      <p className="stepper__count">
        Step {current + 1} of {steps.length}
      </p>
      <ol className="stepper__list">
        {steps.map((step, index) => {
          const state = index < current ? 'done' : index === current ? 'current' : 'todo'
          return (
            <li
              key={step}
              className={`stepper__step stepper__step--${state}`}
              aria-current={state === 'current' ? 'step' : undefined}
            >
              <span className="stepper__marker" aria-hidden="true">
                {state === 'done' ? <Icon name="check" size={14} /> : index + 1}
              </span>
              <span className="stepper__label">
                {step}
                {state === 'done' && <span className="visually-hidden"> (completed)</span>}
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
