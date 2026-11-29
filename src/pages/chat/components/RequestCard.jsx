import { useId } from 'react'
import { Icon, Tag } from '../../../components'

/**
 * Shared shell for the structured cards in a chat thread (referral requests
 * and coffee chat invites): an icon and title, a status badge with a text
 * label (never color alone, IR4), a list of details, and the actions.
 *
 * <RequestCard icon="briefcase" title="Referral request" status={{ label: 'Pending', tone: 'warning' }}
 *              details={[['Company', 'Google'], ['Role', 'SWE Intern']]} actions={…} />
 */
export default function RequestCard({
  icon,
  title,
  status,
  details,
  note,
  footer,
  actions,
  error,
}) {
  const titleId = useId()
  return (
    <article className="request-card" aria-labelledby={titleId}>
      <header className="request-card__header">
        <span className="request-card__icon" aria-hidden="true">
          <Icon name={icon} size={18} />
        </span>
        <h3 id={titleId} className="request-card__title">
          {title}
        </h3>
        {status && (
          <Tag tone={status.tone} className="request-card__status">
            {status.label}
          </Tag>
        )}
      </header>
      {details?.length > 0 && (
        <dl className="request-card__details">
          {details.map(([label, value]) => (
            <div key={label} className="request-card__row">
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {note && <p className="request-card__note">{note}</p>}
      {error && (
        <p className="request-card__error" role="alert">
          <Icon name="alert" size={16} />
          {error}
        </p>
      )}
      {actions && <div className="request-card__actions">{actions}</div>}
      {footer && <p className="request-card__footer">{footer}</p>}
    </article>
  )
}
