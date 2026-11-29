import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { getMeetings, getPendingCoffeeInvites } from '../../api'
import { Avatar, Button, Card, ErrorMessage, Icon, PageHeader, Spinner } from '../../components'
import { ROLES } from '../../constants'
import { useSession } from '../../context/SessionContext'
import { useApi } from '../../hooks/useApi'
import { paths } from '../../routes'
import { formatDateTime, formatTimeRange, fullName } from '../../utils/format'
import ConnectionsDialog from './components/ConnectionsDialog'
import MeetingDialog from './components/MeetingDialog'
import MonthGrid from './components/MonthGrid'
import './Calendar.css'

function initialMonth(dateParam) {
  const d = dateParam ? new Date(`${dateParam}T12:00`) : new Date()
  return Number.isNaN(d.getTime()) ? new Date() : d
}

/**
 * /calendar ("My Calendar", prototype calendar page). The month grid with
 * every confirmed coffee chat (F-H1); ‹ / › change month. Clicking a chat
 * opens its details (F-H2), where it can be cancelled (F-H3). Alumni can
 * click a day or "+ Schedule chat" to invite a student (F-H4). Beside it:
 * upcoming chats and invites still waiting for an answer.
 */
export default function CalendarPage() {
  const { user } = useSession()
  const [searchParams] = useSearchParams()
  const selectedDate = searchParams.get('date')
  const start = initialMonth(selectedDate)
  const [view, setView] = useState({ year: start.getFullYear(), month: start.getMonth() })
  const [openMeeting, setOpenMeeting] = useState(null)
  const [choosing, setChoosing] = useState(null) // { date } while the connections dialog is open
  const [announcement, setAnnouncement] = useState('')
  const headingRef = useRef(null)
  const { data, loading, error, reload } = useApi(
    () => Promise.all([getMeetings(user.id), getPendingCoffeeInvites(user.id)]),
    [user.id],
    { live: true },
  )

  const isAlum = user.role === ROLES.ALUMNI
  const monthLabel = new Date(view.year, view.month, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  })
  const shift = (delta) =>
    setView(({ year, month }) => {
      const d = new Date(year, month + delta, 1)
      return { year: d.getFullYear(), month: d.getMonth() }
    })
  const goToToday = () => {
    const now = new Date()
    setView({ year: now.getFullYear(), month: now.getMonth() })
  }

  const [meetings = [], invites = []] = data ?? []
  const now = new Date()
  const upcoming = meetings.filter((m) => new Date(m.end) >= now).slice(0, 5)

  return (
    <div className="calendar-page">
      <PageHeader
        title="My Calendar"
        subtitle={
          isAlum
            ? 'Your coffee chats. Select a day to schedule one.'
            : 'Coffee chats you’ve accepted. Alumni send invites in Messages.'
        }
        actions={
          isAlum && (
            <Button onClick={() => setChoosing({ date: null })}>
              <Icon name="plus" size={16} />
              Schedule chat
            </Button>
          )
        }
      />
      <p className="visually-hidden" role="status">
        {announcement}
      </p>

      <div className="calendar-layout">
        <Card className="calendar-main">
          <div className="cal-toolbar">
            <div className="cal-toolbar__nav">
              <button
                type="button"
                className="cal-toolbar__arrow"
                aria-label="Previous month"
                onClick={() => shift(-1)}
              >
                <Icon name="chevronLeft" size={20} />
              </button>
              <h2 ref={headingRef} tabIndex={-1} className="cal-toolbar__month" aria-live="polite">
                {monthLabel}
              </h2>
              <button
                type="button"
                className="cal-toolbar__arrow"
                aria-label="Next month"
                onClick={() => shift(1)}
              >
                <Icon name="chevronRight" size={20} />
              </button>
            </div>
            <Button variant="secondary" size="sm" onClick={goToToday}>
              Today
            </Button>
          </div>
          {loading ? (
            <Spinner label="Loading your calendar…" />
          ) : error ? (
            <ErrorMessage error={error} onRetry={reload} />
          ) : (
            <MonthGrid
              year={view.year}
              month={view.month}
              meetings={meetings}
              viewer={user}
              canSchedule={isAlum}
              selectedDate={selectedDate}
              onOpenMeeting={(m) => setOpenMeeting(m)}
              onPickDay={(date) => setChoosing({ date })}
            />
          )}
        </Card>

        <aside className="calendar-aside" aria-label="Agenda">
          <Card as="section" aria-labelledby="upcoming-title" className="agenda">
            <h2 id="upcoming-title" className="agenda__title">
              Upcoming chats
            </h2>
            {loading ? null : upcoming.length === 0 ? (
              <p className="text-sm text-muted">
                {isAlum
                  ? 'Nothing scheduled yet. Pick a day to invite a student.'
                  : 'No coffee chats yet. When an alum invites you, accept it in Messages.'}
              </p>
            ) : (
              <ul className="agenda__list">
                {upcoming.map((m) => {
                  const other = isAlum ? m.student : m.alumni
                  return (
                    <li key={m.id}>
                      <button
                        type="button"
                        className="agenda__item"
                        onClick={() => setOpenMeeting(m)}
                      >
                        <Avatar user={other} size="sm" />
                        <span className="agenda__text">
                          <span className="agenda__name">{fullName(other)}</span>
                          <span className="agenda__when">{formatDateTime(m.start)}</span>
                        </span>
                        <Icon name="chevronRight" size={16} />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>

          {invites.length > 0 && (
            <Card as="section" aria-labelledby="invites-title" className="agenda">
              <h2 id="invites-title" className="agenda__title">
                {isAlum ? 'Waiting for a reply' : 'Invites to answer'}
                <span className="agenda__count">{invites.length}</span>
              </h2>
              <ul className="agenda__list">
                {invites.map((i) => (
                  <li key={i.message.id}>
                    <Link to={paths.chat(i.otherUser.id)} className="agenda__item">
                      <Avatar user={i.otherUser} size="sm" />
                      <span className="agenda__text">
                        <span className="agenda__name">{fullName(i.otherUser)}</span>
                        <span className="agenda__when">
                          {formatTimeRange(i.message.invite.start, i.message.invite.end)}
                        </span>
                      </span>
                      <span className="agenda__action">{isAlum ? 'View' : 'Answer'}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </aside>
      </div>

      <MeetingDialog
        key={openMeeting?.id}
        meeting={openMeeting}
        viewer={user}
        // Dialog puts focus back on the button that opened it (F-H2, IR11).
        onClose={() => setOpenMeeting(null)}
        onCancelled={(m) => {
          setOpenMeeting(null)
          const other = isAlum ? m.student : m.alumni
          setAnnouncement(`Coffee chat with ${fullName(other)} cancelled.`)
          requestAnimationFrame(() => headingRef.current?.focus())
        }}
      />
      {isAlum && (
        <ConnectionsDialog
          open={Boolean(choosing)}
          date={choosing?.date}
          viewer={user}
          onClose={() => setChoosing(null)}
        />
      )}
    </div>
  )
}
