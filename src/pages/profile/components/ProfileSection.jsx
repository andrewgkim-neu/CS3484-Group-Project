import { useId } from 'react'
import { Button, Card } from '../../../components'

/**
 * One section of a profile: a card with a heading and, on your own profile,
 * a visible text "Edit <title>" button (F-E6: testers missed icon-only pens).
 *
 * <ProfileSection title="Education" onEdit={…} editDisabled={…} status="Saved">…</ProfileSection>
 */
export default function ProfileSection({ id, title, onEdit, editDisabled, status, children }) {
  const headingId = useId()
  return (
    <Card as="section" className="profile-section" aria-labelledby={headingId}>
      <div className="profile-section__header">
        <h2 id={headingId} className="profile-section__title">
          {title}
        </h2>
        {/* Always rendered so screen readers announce "Saved" when it appears. */}
        <p className="profile-section__status" role="status">
          {status}
        </p>
        {onEdit && (
          <Button
            id={id ? `edit-${id}` : undefined}
            variant="secondary"
            size="sm"
            onClick={onEdit}
            disabled={editDisabled}
          >
            Edit {title}
          </Button>
        )}
      </div>
      {children}
    </Card>
  )
}
