import { useEffect, useState } from 'react'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'

/** Re-render once a minute so the clock stays current. */
function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])
  return now
}

/**
 * Top of Home: a greeting (the page's <h1>) and, in the corner, today's date
 * and time in the viewer's time zone, as in the Final Prototype ("Nov. 12 2026,
 * 8:00 AM EST").
 */
export default function HomeHeader({ title, subtitle, actions }) {
  const now = useNow()
  useDocumentTitle('Home')
  const date = now.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
  const time = now.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  })
  return (
    <header className="home-header">
      <div className="home-header__text">
        <h1 className="home-header__title">{title}</h1>
        {subtitle && <p className="home-header__subtitle">{subtitle}</p>}
      </div>
      <div className="home-header__side">
        <p className="home-header__clock">
          <time dateTime={now.toISOString()}>
            <span className="home-header__date">{date}</span>
            <span className="home-header__time">{time}</span>
          </time>
        </p>
        {actions}
      </div>
    </header>
  )
}
