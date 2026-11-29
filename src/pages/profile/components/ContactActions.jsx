import { useId } from 'react'
import { Button } from '../../../components'
import { ROLES } from '../../../constants'
import { paths } from '../../../routes'
import { fullName } from '../../../utils/format'

/**
 * Contact buttons on someone else's profile, each with a one-line description
 * of what happens (F-E1, F-E3, IR8). Prototype testers couldn't tell
 * "Request Coffee Chat" from "Send Message" (TF2), so:
 *   - everyone gets Send Message → /chat/:userId (handoff to Christina)
 *   - only an alum viewing a student gets Schedule Coffee Chat → /schedule/:userId
 */
function contactActionsFor(viewer, profile) {
  const actions = [
    {
      key: 'message',
      label: 'Send Message',
      to: paths.chat(profile.id),
      description:
        viewer.role === ROLES.STUDENT && profile.role === ROLES.ALUMNI
          ? 'Ask a question or request a referral'
          : 'Start a conversation',
    },
  ]
  if (viewer.role === ROLES.ALUMNI && profile.role === ROLES.STUDENT) {
    actions.push({
      key: 'schedule',
      label: 'Schedule Coffee Chat',
      to: paths.schedule(profile.id),
      state: { from: { label: fullName(profile), to: paths.profile(profile.id) } },
      description: 'Invite them to a coffee chat at a date and time you pick',
      variant: 'secondary',
    })
  }
  return actions
}

export default function ContactActions({ viewer, profile }) {
  const baseId = useId()
  return (
    <div className="contact-actions">
      {contactActionsFor(viewer, profile).map((action) => {
        const descriptionId = `${baseId}-${action.key}`
        return (
          <div key={action.key} className="contact-actions__item">
            <Button
              to={action.to}
              state={action.state}
              variant={action.variant ?? 'primary'}
              aria-describedby={descriptionId}
            >
              {action.label}
            </Button>
            <p id={descriptionId} className="contact-actions__description">
              {action.description}
            </p>
          </div>
        )
      })}
    </div>
  )
}
