import { useEffect, useId, useRef, useState } from 'react'
import { Icon } from '../../../components'

/**
 * A row of cards, a few at a time, with arrows to page through the rest
 * (Final Prototype: "Recommended Connections" and "Open Referrals"; F-C2).
 * As in the paper prototype, the arrows are tall bars beside the cards: ›
 * on the right, ‹ on the left. On phones they sit below the cards.
 *
 * <CardRow title="Recommended Connections" items={alumni} pageSize={3}
 *          getKey={(a) => a.id} renderItem={(a) => <RecommendedCard alum={a} />} />
 *
 * `action` (optional) goes in the header, e.g. a "See all" link.
 * `notice` (optional) shows under the header, e.g. an Undo message.
 *
 * Accessible: arrows have labels, are disabled at the ends, a live status
 * says which cards are showing ("Showing 4–6 of 6"), and if the arrow you
 * pressed becomes disabled, focus moves to the other one instead of being lost.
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
  const prevRef = useRef(null)
  const nextRef = useRef(null)
  const focusAfterPaging = useRef(null) // the arrow to focus once the page changes

  // If items were removed (e.g. a dismissed suggestion), don't stay on a page
  // that no longer has anything on it.
  const lastPageStart = Math.max(0, Math.floor((items.length - 1) / pageSize) * pageSize)
  const start = Math.min(requestedStart, lastPageStart)
  const visible = items.slice(start, start + pageSize)
  const paged = items.length > pageSize
  const canGoBack = start > 0
  const canGoForward = start + pageSize < items.length
  const noun = title.toLowerCase()

  const goTo = (nextStart, otherArrow) => {
    setStart(nextStart)
    const atEnd = nextStart === 0 || nextStart + pageSize >= items.length
    // The pressed arrow is about to be disabled (and would drop focus), so
    // focus the other arrow, after this render enables it.
    if (atEnd) focusAfterPaging.current = otherArrow
  }
  useEffect(() => {
    focusAfterPaging.current?.current?.focus()
    focusAfterPaging.current = null
  }, [start])

  return (
    <section className="card-row" aria-labelledby={headingId}>
      <div className="card-row__header">
        <h2 id={headingId} className="card-row__title">
          {title}
        </h2>
        {(paged || action) && (
          <div className="card-row__meta">
            {paged && (
              <p className="card-row__status" role="status">
                Showing {start + 1}–{Math.min(start + pageSize, items.length)} of {items.length}
              </p>
            )}
            {action}
          </div>
        )}
      </div>
      {notice}
      {items.length === 0 ? (
        empty
      ) : (
        <div className={`card-row__body ${paged ? 'card-row__body--paged' : ''}`.trim()}>
          {paged && (
            <button
              ref={prevRef}
              type="button"
              className="card-row__side card-row__side--prev"
              onClick={() => goTo(Math.max(0, start - pageSize), nextRef)}
              disabled={!canGoBack}
              aria-label={`Previous ${noun}`}
            >
              <Icon name="chevronLeft" size={22} />
            </button>
          )}
          {/* key={start} replays the fade-in each time you page. */}
          <ul key={start} className="card-row__list">
            {visible.map((item) => (
              <li key={getKey(item)}>{renderItem(item)}</li>
            ))}
          </ul>
          {paged && (
            <button
              ref={nextRef}
              type="button"
              className="card-row__side card-row__side--next"
              onClick={() => goTo(start + pageSize, prevRef)}
              disabled={!canGoForward}
              aria-label={`More ${noun}`}
            >
              <Icon name="chevronRight" size={22} />
            </button>
          )}
        </div>
      )}
    </section>
  )
}
