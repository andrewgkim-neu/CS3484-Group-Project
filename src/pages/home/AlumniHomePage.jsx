import { Link } from 'react-router'
import { getConversations, getMeetings, getPendingReferralRequests } from '../../api'
import { Avatar, Button, Card, Icon } from '../../components'
import { useSession } from '../../context/SessionContext'
import { useApi } from '../../hooks/useApi'
import { paths } from '../../routes'
import { formatDateTime, fullName, timeAgo } from '../../utils/format'
import HomeHeader from './components/HomeHeader'
import Loadable from './components/Loadable'
import './Home.css'

/**
 * Alumni Home (F-C6): what needs your attention. Pending referral requests,
 * upcoming coffee chats, and recent conversations, plus a New post button.
 */
export default function AlumniHomePage() {
  const { user } = useSession()
  const requests = useApi(() => getPendingReferralRequests(user.id), [user.id], { live: true })
  const meetings = useApi(() => getMeetings(user.id), [user.id], { live: true })
  const conversations = useApi(() => getConversations(user.id), [user.id], { live: true })

  const upcoming = (meetings.data ?? []).filter((m) => new Date(m.start) >= new Date())
  const recent = (conversations.data ?? []).filter((c) => c.lastMessage).slice(0, 4)

  return (
    <div className="home">
      <HomeHeader
        title={`Welcome back, ${user.firstName}`}
        subtitle="Here’s who’s reached out and what’s coming up."
        actions={
          <>
            <Button variant="secondary" to={paths.search}>
              <Icon name="search" />
              Find students
            </Button>
            <Button to={paths.newPost}>
              <Icon name="plus" />
              New post
            </Button>
          </>
        }
      />

      <div className="home-panels">
        <HomePanel title="Referral requests" icon="inbox" count={requests.data?.length}>
          <Loadable {...state(requests)} label="Loading requests…">
            {requests.data?.length ? (
              <ul className="home-list">
                {requests.data.map(({ message, student }) => (
                  <li key={message.id} className="home-list__item">
                    <Avatar user={student} size="sm" />
                    <div className="home-list__main">
                      <Link to={paths.profile(student.id)} className="home-list__name">
                        {fullName(student)}
                      </Link>
                      <p className="home-list__detail">
                        {message.referral.role} at {message.referral.company}
                      </p>
                      <p className="home-list__meta">{timeAgo(message.createdAt)}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      to={paths.chat(student.id)}
                      aria-label={`Review ${fullName(student)}’s referral request`}
                    >
                      Review
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="home-empty">No pending referral requests.</p>
            )}
          </Loadable>
        </HomePanel>

        <HomePanel title="Upcoming coffee chats" icon="calendar" count={upcoming.length}>
          <Loadable {...state(meetings)} label="Loading coffee chats…">
            {upcoming.length ? (
              <ul className="home-list">
                {upcoming.map((meeting) => (
                  <li key={meeting.id} className="home-list__item">
                    <Avatar user={meeting.student} size="sm" />
                    <div className="home-list__main">
                      <Link to={paths.profile(meeting.student.id)} className="home-list__name">
                        {fullName(meeting.student)}
                      </Link>
                      {meeting.topic && <p className="home-list__detail">{meeting.topic}</p>}
                      <p className="home-list__meta">
                        <time dateTime={meeting.start}>{formatDateTime(meeting.start)}</time>
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="home-empty">No coffee chats scheduled.</p>
            )}
            <Link to={paths.calendar} className="home-panel__more">
              Open calendar
            </Link>
          </Loadable>
        </HomePanel>

        <HomePanel title="Recent messages" icon="chat" wide>
          <Loadable {...state(conversations)} label="Loading messages…">
            {recent.length ? (
              <ul className="home-list">
                {recent.map((convo) => (
                  <li key={convo.id}>
                    <Link
                      to={paths.chat(convo.otherUser.id)}
                      className="home-list__item home-list__link"
                    >
                      <Avatar user={convo.otherUser} size="sm" />
                      <div className="home-list__main">
                        <span className="home-list__name">{fullName(convo.otherUser)}</span>
                        <p className="home-list__detail home-list__preview">
                          {convo.lastMessage.senderId === user.id && 'You: '}
                          {convo.lastMessage.body ||
                            (convo.lastMessage.type === 'referral_request' && 'Referral request')}
                        </p>
                      </div>
                      <span className="home-list__meta">{timeAgo(convo.updatedAt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="home-empty">No messages yet.</p>
            )}
            <Link to={paths.chatList} className="home-panel__more">
              All messages
            </Link>
          </Loadable>
        </HomePanel>
      </div>
    </div>
  )
}

const state = ({ loading, error, reload }) => ({ loading, error, onRetry: reload })

function HomePanel({ title, icon, count, wide, children }) {
  const headingId = `home-panel-${icon}`
  return (
    <Card
      as="section"
      className={`home-panel ${wide ? 'home-panel--wide' : ''}`.trim()}
      aria-labelledby={headingId}
    >
      <h2 id={headingId} className="home-panel__title">
        <Icon name={icon} size={18} />
        {title}
        {count > 0 && <span className="home-panel__count">{count}</span>}
      </h2>
      {children}
    </Card>
  )
}
