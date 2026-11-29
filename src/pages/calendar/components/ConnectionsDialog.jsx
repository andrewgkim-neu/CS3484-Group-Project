import { useId, useState } from 'react'
import { useNavigate } from 'react-router'
import { getConversations, getStudents } from '../../../api'
import { Avatar, Dialog, Icon, Spinner } from '../../../components'
import { useApi } from '../../../hooks/useApi'
import { paths } from '../../../routes'
import { fullName, userHeadline } from '../../../utils/format'

/**
 * "Who do you want to meet?" (prototype calendar page: the Alumni Connections
 * list beside the calendar). Students the alum has messaged come first.
 * Choosing one opens Schedule Coffee Chat with the picked date filled in (F-H4).
 */
export default function ConnectionsDialog({ open, date, viewer, onClose }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const searchId = useId()
  const { data, loading } = useApi(
    () =>
      open ? Promise.all([getConversations(viewer.id), getStudents()]) : Promise.resolve(null),
    [open, viewer.id],
  )

  const [conversations = [], students = []] = data ?? []
  const recentIds = conversations.filter((c) => c.lastMessage).map((c) => c.otherUser.id)
  const q = query.trim().toLowerCase()
  const matches = students
    .filter(
      (s) => !q || fullName(s).toLowerCase().includes(q) || s.major?.toLowerCase().includes(q),
    )
    .sort((a, b) => {
      const ra = recentIds.indexOf(a.id)
      const rb = recentIds.indexOf(b.id)
      if (ra !== rb) return (ra === -1 ? 999 : ra) - (rb === -1 ? 999 : rb)
      return fullName(a).localeCompare(fullName(b))
    })

  const when = date
    ? new Date(`${date}T12:00`).toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      })
    : null

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Schedule a coffee chat"
      description={when ? `Who would you like to meet on ${when}?` : 'Who would you like to meet?'}
    >
      <div className="connections">
        <div className="chat-search connections__search">
          <label htmlFor={searchId} className="visually-hidden">
            Search students
          </label>
          <Icon name="search" size={16} />
          <input
            id={searchId}
            type="search"
            className="chat-search__input"
            placeholder="Search by name or major"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        {loading ? (
          <Spinner label="Loading students…" />
        ) : matches.length === 0 ? (
          <p className="text-sm text-muted" role="status">
            No students match “{query.trim()}”.
          </p>
        ) : (
          <ul className="connections__list">
            {matches.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  className="connections__row"
                  onClick={() => navigate(`${paths.schedule(s.id)}${date ? `?date=${date}` : ''}`)}
                >
                  <Avatar user={s} size="sm" />
                  <span className="connections__text">
                    <span className="connections__name">{fullName(s)}</span>
                    <span className="connections__meta">{userHeadline(s)}</span>
                  </span>
                  {recentIds.includes(s.id) && <span className="connections__badge">Messaged</span>}
                  <Icon name="chevronRight" size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  )
}
