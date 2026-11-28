import { useId } from 'react'
import { Card } from '../../../components'
import { Icon } from './icons'

/**
 * One section of a profile, with an icon heading (Final Prototype).
 *
 *   variant="card" – its own card (My Profile)
 *   variant="flat" – a block inside a shared panel, divided by lines (public profile)
 *
 * On your own profile it gets an Edit button in the corner. The prototype used
 * pencil icons alone, but testers didn't notice them (TF1), so the button shows
 * the pencil AND the word "Edit"; screen readers hear "Edit <title>" (F-E6).
 */
export default function ProfileSection({
  id,
  title,
  icon,
  variant = 'card',
  onEdit,
  editDisabled,
  status,
  children,
}) {
  const headingId = useId()
  const Wrapper = variant === 'card' ? Card : 'section'
  const wrapperProps = variant === 'card' ? { as: 'section' } : {}
  return (
    <Wrapper
      {...wrapperProps}
      className={`profile-section profile-section--${variant}`}
      aria-labelledby={headingId}
    >
      <div className="profile-section__header">
        <h2 id={headingId} className="profile-section__title">
          {icon && <Icon name={icon} />}
          {title}
        </h2>
        {/* Always rendered so screen readers announce "Saved" when it appears. */}
        <p className="profile-section__status" role="status">
          {status}
        </p>
        {onEdit && (
          <button
            type="button"
            id={id ? `edit-${id}` : undefined}
            className="profile-section__edit"
            onClick={onEdit}
            disabled={editDisabled}
            // Visible text is "Edit"; the full name includes the section (label-in-name).
            aria-label={`Edit ${title}`}
          >
            <Icon name="pencil" />
            Edit
          </button>
        )}
      </div>
      {children}
    </Wrapper>
  )
}
