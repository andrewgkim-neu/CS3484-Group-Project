import { Outlet } from 'react-router'
import { useSession } from '../../context/SessionContext'
import DevToolbar from '../DevToolbar/DevToolbar'
import NavBar from '../NavBar/NavBar'

const SHOW_DEV_TOOLS = import.meta.env.DEV || import.meta.env.VITE_SHOW_DEV_TOOLS === 'true'

/**
 * Wraps every page: skip link, nav, main content area, dev toolbar.
 * Logged-in users get the side nav, so the content shifts right of it.
 */
export default function Layout() {
  const { user } = useSession()
  const withSidenav = Boolean(user?.onboarded)
  return (
    <div className={`app-shell ${withSidenav ? 'app-shell--sidenav' : ''}`.trim()}>
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <NavBar />
      <main id="main" className="app-main container" tabIndex={-1}>
        <Outlet />
      </main>
      {SHOW_DEV_TOOLS && <DevToolbar />}
    </div>
  )
}
