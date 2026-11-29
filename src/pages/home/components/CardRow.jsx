import { useId, useState } from 'react'
import { Icon } from '../../../components'

/**
 * A row of cards, a few at a time, with ‹ › arrows to page through the rest
 * (Final Prototype: "Recommended Connections" and "Open Referrals"; F-C2).
 *
 * <CardRow title="Recommended Connections" items={alumni} pageSize={3}
 *          getKey={(a) => a.id} renderItem={(a) => <RecommendedCard alum={a} />} />
 *
 * `action` (optional) goes next to the arrows, e.g. a "See all" link.
 * `notice` (optional) shows under the header, e.g. an Undo message.
 *
 * Accessible: arrows have labels, are disabled at the ends, and a live status
 * says which cards are showing ("Showing 4–6 of 6").
 */
export default function CardRow({
  title,
  items,
  pageSize = 3,
  getKey,
  renderItem,
  empty,
  action,
  notice,
}) {
  const headingId = useId()
  const [requestedStart, setStart] = useState(0)
  // If items were removed (e.g. a dismissed suggestion), don't stay on a page
  // that no longer has anything on it.
  const lastPageStart = Math.max(0, Math.floor((items.length - 1) / pageSize) * pageSize)
  const start = Math.min(requestedStart, lastPageStart)
  const visible = items.slice(start, start + pageSize)
  const canGoBack = start > 0
  const canGoForward = start + pageSize < items.length
  const noun = title.toLowerCase()

  return (
    <section className="card-row" aria-labelledby={headingId}>
      <div className="card-row__header">
        <h2 id={headingId} className="card-row__title">
          {title}
        </h2>
        {(items.length > pageSize || action) && (
          <div className="card-row__arrows">
            {action}
            {items.length > pageSize && (
              <>
                <p className="card-row__status" role="status">
                  Showing {start + 1}–{Math.min(start + pageSize, items.length)} of {items.length}
                </p>
                <button
                  type="button"
                  className="card-row__arrow"
                  onClick={() => setStart(Math.max(0, start - pageSize))}
                  disabled={!canGoBack}
                  aria-label={`Previous ${noun}`}
                >
                  <Icon name="chevronLeft" size={18} />
                </button>
                <button
                  type="button"
                  className="card-row__arrow"
                  onClick={() => setStart(start + pageSize)}
                  disabled={!canGoForward}
                  aria-label={`More ${noun}`}
                >
                  <Icon name="chevronRight" size={18} />
                </button>
              </>
            )}
          </div>
        )}
      </div>
      {notice}
      {items.length === 0 ? (
        empty
      ) : (
        // key={start} replays the fade-in each time you page.
        <ul key={start} className="card-row__list">
          {visible.map((item) => (
            <li key={getKey(item)}>{renderItem(item)}</li>
          ))}
        </ul>
      )}
    </section>
  )
}
