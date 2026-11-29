import { Icon } from '../../../components'
import { formatTime, fullName, toDateInputValue } from '../../../utils/format'

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** Every day shown for a month: whole weeks, Sunday first, as in the prototype. */
function monthDays(year, month) {
  const first = new Date(year, month, 1)
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const weeks = Math.ceil((first.getDay() + daysInMonth) / 7)
  return Array.from(
    { length: weeks * 7 },
    // Noon, so the day never shifts when shown in another time zone.
    (_, i) => new Date(year, month, 1 - first.getDay() + i, 12),
  )
}

/**
 * The month as a table: weekday column headers, one cell per day, and each
 * coffee chat as a button on its date (F-H1, F-H2). For alumni, each future
 * day's number is a button that starts scheduling on that date (F-H4).
 */
export default function MonthGrid({
  year,
  month,
  meetings,
  viewer,
  canSchedule,
  selectedDate,
  onOpenMeeting,
  onPickDay,
}) {
  const days = monthDays(year, month)
  const today = toDateInputValue(new Date())
  const byDay = Object.groupBy
    ? Object.groupBy(meetings, (m) => toDateInputValue(m.start))
    : meetings.reduce((acc, m) => {
        const key = toDateInputValue(m.start)
        ;(acc[key] ??= []).push(m)
        return acc
      }, {})
  const weeks = []
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7))
  const monthLabel = new Date(year, month, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  })

  return (
    <table className="cal-grid">
      <caption className="visually-hidden">
        {monthLabel}
        {canSchedule && '. Choose a day to schedule a coffee chat on it.'}
      </caption>
      <thead>
        <tr>
          {WEEKDAYS.map((d) => (
            <th key={d} scope="col" abbr={d}>
              <span aria-hidden="true">{d.slice(0, 3)}</span>
              <span className="visually-hidden">{d}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week) => (
          <tr key={toDateInputValue(week[0])}>
            {week.map((day) => {
              const key = toDateInputValue(day)
              const inMonth = day.getMonth() === month
              const isPast = key < today
              const events = byDay[key] ?? []
              const longDate = day.toLocaleDateString(undefined, {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })
              const classes = [
                'cal-day',
                !inMonth && 'cal-day--outside',
                key === today && 'cal-day--today',
                key === selectedDate && 'cal-day--selected',
                isPast && 'cal-day--past',
              ]
                .filter(Boolean)
                .join(' ')
              return (
                <td key={key} className={classes}>
                  {canSchedule && !isPast ? (
                    <button
                      type="button"
                      className="cal-day__number cal-day__number--button"
                      aria-label={`Schedule a coffee chat on ${longDate}`}
                      onClick={() => onPickDay(key)}
                    >
                      <span aria-hidden="true">{day.getDate()}</span>
                      <Icon name="plus" size={12} />
                    </button>
                  ) : (
                    <span className="cal-day__number">
                      {day.getDate()}
                      {key === today && <span className="visually-hidden"> (today)</span>}
                    </span>
                  )}
                  {events.length > 0 && (
                    <ul className="cal-day__events">
                      {events.map((m) => {
                        const other = viewer.id === m.alumniId ? m.student : m.alumni
                        return (
                          <li key={m.id}>
                            <button
                              type="button"
                              className="cal-event"
                              data-meeting-id={m.id}
                              aria-label={`Coffee chat with ${fullName(other)}, ${longDate} at ${formatTime(m.start)}`}
                              onClick={() => onOpenMeeting(m)}
                            >
                              <span className="cal-event__time">{formatTime(m.start)}</span>
                              <span className="cal-event__text">{other.firstName}</span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
