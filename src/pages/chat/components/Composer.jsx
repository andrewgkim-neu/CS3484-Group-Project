import { forwardRef, useId, useLayoutEffect, useRef, useState } from 'react'
import { Icon } from '../../../components'

const MAX_HEIGHT = 160

/**
 * "Write a message" box (F-F5). Enter sends; Shift+Enter adds a new line.
 * Send is disabled while the box is empty or only spaces. The box grows with
 * its text up to a few lines, then scrolls.
 */
const Composer = forwardRef(function Composer({ onSend, recipientName }, ref) {
  const [value, setValue] = useState('')
  const id = useId()
  const innerRef = useRef(null)
  const setRefs = (el) => {
    innerRef.current = el
    if (typeof ref === 'function') ref(el)
    else if (ref) ref.current = el
  }
  const canSend = value.trim().length > 0

  useLayoutEffect(() => {
    const el = innerRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`
  }, [value])

  const send = () => {
    if (!canSend) return
    onSend(value.trim())
    setValue('')
  }

  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault()
        send()
      }}
    >
      <label htmlFor={id} className="visually-hidden">
        Write a message to {recipientName}
      </label>
      <textarea
        ref={setRefs}
        id={id}
        className="composer__input"
        rows={1}
        placeholder="Write a message…"
        value={value}
        aria-describedby={`${id}-hint`}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            send()
          }
        }}
      />
      <button type="submit" className="composer__send" disabled={!canSend}>
        <Icon name="send" size={18} />
        Send
      </button>
      <p id={`${id}-hint`} className="composer__hint">
        Press Enter to send, Shift + Enter for a new line
      </p>
    </form>
  )
})

export default Composer
