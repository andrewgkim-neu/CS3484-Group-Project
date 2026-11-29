import { Link } from 'react-router'
import Icon from '../Icon/Icon'
import './Breadcrumbs.css'

/**
 * Where you are, and the way back: "Home › Maria Gonzalez › Referrals at Google".
 * Every step but the last is a link; the last is the current page
 * (aria-current="page"). Long names are shortened with "…" but keep their
 * full text for screen readers and as a tooltip.
 *
 * <Breadcrumbs items={[{ label: 'Home', to: paths.home }, { label: name }]} />
 *
 * Pages build the trail with `trailFrom(location, fallback)`: a link that
 * opens the page can pass `state={{ from: { label, to } }}` (e.g. search
 * results, so the crumb returns to the same filters); otherwise the page's
 * usual parent is used.
 */
export default function Breadcrumbs({ items }) {
  const steps = items.filter(Boolean)
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <ol className="breadcrumbs__list">
        {steps.map((step, i) => {
          const last = i === steps.length - 1
          return (
            <li key={`${step.label}-${i}`} className="breadcrumbs__item">
              {last || !step.to ? (
                <span
                  className="breadcrumbs__current"
                  aria-current={last ? 'page' : undefined}
                  title={step.label}
                >
                  {step.label}
                </span>
              ) : (
                <Link to={step.to} className="breadcrumbs__link" title={step.label}>
                  {i === 0 && step.icon && <Icon name={step.icon} size={14} />}
                  {step.label}
                </Link>
              )}
              {!last && <Icon name="chevronRight" size={14} className="breadcrumbs__sep" />}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
