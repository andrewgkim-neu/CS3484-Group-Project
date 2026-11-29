import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { getMeetings, getPendingCoffeeInvites, getUser, sendCoffeeInvite } from '../../api'
import {
  Avatar,
  Breadcrumbs,
  Button,
  crumbFrom,
  Card,
  EmptyState,
  ErrorMessage,
  Icon,
  PageHeader,
  SegmentedControl,
  Spinner,
  TextArea,
  TextField,
  TimeSelect,
} from '../../components'
import { COFFEE_DURATIONS, ROLES } from '../../constants'
import { useSession } from '../../context/SessionContext'
import { useApi } from '../../hooks/useApi'
import { paths } from '../../routes'
import {
  formatDuration,
  fromDateAndTime,
  formatTime,
  fullName,
  toDateInputValue,
  userHeadline,
} from '../../utils/format'
import './Calendar.css'

const DURATION_OPTIONS = COFFEE_DURATIONS.map((m) => ({ value: m, label: `${m} min` }))

function startOf(form) {
  if (!form.date || !form.time) return null
  return fromDateAndTime(form.date, form.time)
}

function validate(form) {
  const start = startOf(form)
  const errors = {
    date: form.date ? '' : 'Pick a date',
    time: form.time ? '' : 'Pick a start time',
    meetingLink:
      form.meetingLink.trim() && !/^https?:\/\/\S+\.\S+/i.test(form.meetingLink.trim())
        ? 'Enter a full link, like https://zoom.us/j/123'
        : '',
  }
  if (start && start <= new Date()) errors.time = 'Pick a time in the future'
  return Object.fromEntries(Object.entries(errors).filter(([, m]) => m))
}

/** The alum's chats and pending invites on the chosen day, to avoid clashes. */
function DayAgenda({ date, busy, clash }) {
  const label = date
    ? new Date(`${date}T12:00`).toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      })
    : null
  return (
    <section className="schedule-agenda" aria-labelledby="agenda-title">
      <h2 id="agenda-title" className="schedule-aside__title">
        {label ? `Your calendar on ${label}` : 'Your calendar'}
      </h2>
      {!date ? (
        <p className="text-sm text-muted">Pick a date to see what else you have that day.</p>
      ) : busy.length === 0 ? (
        <p className="schedule-agenda__free">
          <Icon name="check" size={16} />
          Nothing else that day
        </p>
      ) : (
        <ul className="schedule-agenda__list">
          {busy.map((b) => (
            <li
              key={b.id}
              className={`schedule-agenda__item ${clash?.id === b.id ? 'schedule-agenda__item--clash' : ''}`.trim()}
            >
              <span className="schedule-agenda__time">
                {formatTime(b.start)} – {formatTime(b.end)}
              </span>
              <span>
                {b.label}
                {b.pending && <span className="schedule-agenda__pending"> (invite pending)</span>}
                {clash?.id === b.id && (
                  <strong className="schedule-agenda__clash"> Overlaps</strong>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/**
 * /schedule/:userId (alumni only, F-G1–F-G3): invite a student to a coffee
 * chat. Date (pre-filled from ?date= when opened from the calendar, F-H4),
 * start time, length, description, and meeting link. Problems show as an
 * "Invite Error" (F-G2); a clash with the alum's calendar is flagged as soon
 * as it's picked. Sending opens the chat, where the invite card now sits.
 */
export default function ScheduleCoffeePage() {
  const { userId } = useParams()
  const [searchParams] = useSearchParams()
  const { user } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const { data: student, loading, error, reload } = useApi(() => getUser(userId), [userId])
  const { data: calendar } = useApi(
    () => Promise.all([getMeetings(user.id), getPendingCoffeeInvites(user.id)]),
    [user.id],
    { live: true },
  )

  const [form, setForm] = useState({
    date: searchParams.get('date') ?? '',
    time: '',
    durationMinutes: user.settings?.meetingLength ?? 30,
    description: '',
    meetingLink: user.settings?.meetingLink ?? '',
  })
  const [errors, setErrors] = useState({})
  const [inviteError, setInviteError] = useState('')
  const [sending, setSending] = useState(false)
  const formRef = useRef(null)
  const focusInvalid = useRef(false)
  useEffect(() => {
    if (!focusInvalid.current) return
    focusInvalid.current = false
    formRef.current?.querySelector('[aria-invalid="true"]')?.focus()
  }, [errors])

  if (loading) return <Spinner label="Loading…" />
  if (error || student?.role !== ROLES.STUDENT) {
    if (error && error.status !== 404) return <ErrorMessage error={error} onRetry={reload} />
    return (
      <EmptyState
        headingLevel={1}
        title="You can only invite students"
        action={<Button to={paths.calendar}>Go to calendar</Button>}
      >
        Coffee chat invites go from alumni to students.
      </EmptyState>
    )
  }

  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
    setInviteError('')
  }

  const [meetings = [], invites = []] = calendar ?? []
  const busy = form.date
    ? [
        ...meetings.map((m) => ({
          id: m.id,
          start: m.start,
          end: m.end,
          label: `Coffee chat with ${fullName(m.student)}`,
        })),
        ...invites
          .filter((i) => i.message.senderId === user.id)
          .map((i) => ({
            id: i.message.id,
            start: i.message.invite.start,
            end: i.message.invite.end,
            label: `Invite to ${fullName(i.otherUser)}`,
            pending: true,
          })),
      ]
        .filter((b) => toDateInputValue(b.start) === form.date)
        .sort((a, b) => a.start.localeCompare(b.start))
    : []
  const start = startOf(form)
  const end = start && new Date(start.getTime() + form.durationMinutes * 60_000)
  const clash = start && busy.find((b) => new Date(b.start) < end && start < new Date(b.end))

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = validate(form)
    setErrors(next)
    if (Object.keys(next).length) {
      setInviteError(Object.values(next)[0])
      focusInvalid.current = true
      return
    }
    setSending(true)
    try {
      await sendCoffeeInvite({
        alumniId: user.id,
        studentId: student.id,
        start: start.toISOString(),
        durationMinutes: form.durationMinutes,
        description: form.description,
        meetingLink: form.meetingLink,
      })
      navigate(paths.chat(student.id), {
        state: { notice: `Coffee chat invite sent to ${student.firstName}.` },
      })
    } catch (err) {
      setInviteError(err.message)
      setSending(false)
    }
  }

  const name = fullName(student)
  return (
    <div className="schedule">
      <Breadcrumbs
        items={[
          crumbFrom(location, { label: 'Calendar', to: paths.calendar, icon: 'calendar' }),
          { label: `Coffee chat with ${name}` },
        ]}
      />
      <PageHeader
        title={`Coffee chat with ${name}`}
        subtitle={`${student.firstName} gets an invite in your chat and can accept or decline it.`}
      />
      <div className="schedule__layout">
        <Card as="form" ref={formRef} className="schedule__form" onSubmit={handleSubmit} noValidate>
          {inviteError && (
            <div className="invite-error" role="alert">
              <Icon name="alert" size={18} />
              <p>
                <strong>Invite Error: </strong>
                {inviteError}
              </p>
            </div>
          )}
          <div className="form-grid">
            <TextField
              label="Date"
              type="date"
              required
              min={toDateInputValue(new Date())}
              value={form.date}
              onChange={(e) => set('date')(e.target.value)}
              error={errors.date}
            />
            <TimeSelect
              label="Start time"
              required
              value={form.time}
              onChange={set('time')}
              error={errors.time}
            />
          </div>
          <SegmentedControl
            label="Length"
            options={DURATION_OPTIONS}
            value={form.durationMinutes}
            onChange={set('durationMinutes')}
          />
          {start && end && (
            <p
              className={`schedule__summary ${clash ? 'schedule__summary--clash' : ''}`.trim()}
              role="status"
            >
              <Icon name={clash ? 'alert' : 'clock'} size={16} />
              {clash
                ? `This overlaps “${clash.label}” (${formatTime(clash.start)} – ${formatTime(clash.end)}). Pick another time.`
                : `${formatTime(start)} – ${formatTime(end)} (${formatDuration(form.durationMinutes)}), your time`}
            </p>
          )}
          <TextArea
            label="Description"
            rows={3}
            placeholder="What you’d like to talk about, e.g. resume review or co-op advice."
            value={form.description}
            onChange={(e) => set('description')(e.target.value)}
          />
          <TextField
            label="Meeting link"
            type="url"
            inputMode="url"
            placeholder="https://zoom.us/j/…"
            hint="Zoom, Google Meet, or Teams. You can also share it in the chat later."
            value={form.meetingLink}
            onChange={(e) => set('meetingLink')(e.target.value)}
            error={errors.meetingLink}
          />
          <div className="schedule__actions">
            <Button variant="secondary" onClick={() => navigate(-1)}>
              Cancel
            </Button>
            <Button type="submit" loading={sending}>
              <Icon name="send" size={16} />
              Send request
            </Button>
          </div>
        </Card>

        <aside className="schedule-aside" aria-label="Details">
          <Card className="schedule-person">
            <h2 className="schedule-aside__title">Inviting</h2>
            <div className="schedule-person__row">
              <Avatar user={student} />
              <div>
                <p className="schedule-person__name">
                  <Link to={paths.profile(student.id)}>{name}</Link>
                </p>
                <p className="text-sm text-muted">{userHeadline(student)}</p>
              </div>
            </div>
          </Card>
          <Card>
            <DayAgenda date={form.date} busy={busy} clash={clash} />
          </Card>
        </aside>
      </div>
    </div>
  )
}
