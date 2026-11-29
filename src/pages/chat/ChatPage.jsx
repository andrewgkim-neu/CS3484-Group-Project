import { useParams } from 'react-router'
import { Icon } from '../../components'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import ChatThread from './ChatThread'
import ConversationList from './ConversationList'
import './Chat.css'

/**
 * /chat and /chat/:userId (prototype page 3): conversations on the left, the
 * open thread on the right. On phones only one pane shows at a time; the
 * thread has an "All messages" link back to the list.
 */
export default function ChatPage() {
  const { userId } = useParams()
  useDocumentTitle('Messages')
  return (
    <div className={`chat ${userId ? 'chat--open' : ''}`.trim()}>
      <ConversationList selectedUserId={userId} />
      <section className="chat-pane" aria-label="Conversation">
        {userId ? (
          // A new key per person resets the thread's outbox and dialogs.
          <ChatThread key={userId} userId={userId} />
        ) : (
          <div className="chat-pane__placeholder">
            <Icon name="chat" size={40} />
            <p className="chat-pane__placeholder-title">Pick a conversation</p>
            <p className="text-muted">Choose someone on the left to see your messages.</p>
          </div>
        )}
      </section>
    </div>
  )
}
