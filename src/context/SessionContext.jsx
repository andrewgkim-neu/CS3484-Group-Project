// Mock session: who is logged in, and whether they're a student or an alum.
//
//   const { user, isStudent, isAlumni, login, logout } = useSession()
//
// `user` is null when logged out. `loading` is true only during the first
// check on page load.

import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useNavigate } from 'react-router'
import * as api from '../api'
import { ROLES } from '../constants'
import { setDisplayTimeZone } from '../utils/format'

const SessionContext = createContext(null)

export function SessionProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  const refreshUser = useCallback(async () => {
    const current = await api.getCurrentUser()
    setUser(current)
    return current
  }, [])

  useEffect(() => {
    let active = true
    api.getCurrentUser().then((current) => {
      if (!active) return
      setUser(current)
      setLoading(false)
    })
    // Keep `user` fresh when anything edits it (profile edits, onboarding, reset).
    const unsubscribe = api.subscribe(() => {
      api.getCurrentUser().then((current) => active && setUser(current))
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  // Settings (F-I2): show times in the chosen zone. Set during render so every
  // child formats with it on this same render.
  setDisplayTimeZone(user?.settings?.timeZone)
  // Settings → Accessibility: page-wide switches read by global.css.
  const reduceMotion = Boolean(user?.settings?.reduceMotion)
  const largeText = Boolean(user?.settings?.largeText)
  useEffect(() => {
    const root = document.documentElement
    root.toggleAttribute('data-reduce-motion', reduceMotion)
    root.toggleAttribute('data-large-text', largeText)
  }, [reduceMotion, largeText])

  const value = useMemo(
    () => ({
      user,
      loading,
      isLoggedIn: Boolean(user),
      isStudent: user?.role === ROLES.STUDENT,
      isAlumni: user?.role === ROLES.ALUMNI,
      refreshUser,
      login: async (email, password) => {
        const u = await api.login(email, password)
        setUser(u)
        return u
      },
      signup: async (input) => {
        const u = await api.signup(input)
        setUser(u)
        return u
      },
      /**
       * Log out. Pass `redirectTo` to go somewhere afterwards, e.g.
       * logout({ redirectTo: paths.landing }). Clearing the user and changing
       * the URL happen in one update; otherwise the route guard would see a
       * logged-out user on a protected page and bounce them to /login first.
       */
      logout: async ({ redirectTo, state } = {}) => {
        await api.logout()
        startTransition(() => {
          setUser(null)
          if (redirectTo) navigate(redirectTo, { replace: true, state })
        })
      },
      /**
       * Delete the logged-in account (F-I3), then go to `redirectTo`. The page
       * changes first, in the same update that clears the user, so the route
       * guard never bounces through /login and drops `state` (e.g. a notice).
       */
      deleteAccount: async ({ redirectTo, state } = {}) => {
        const id = user?.id
        startTransition(() => {
          setUser(null)
          if (redirectTo) navigate(redirectTo, { replace: true, state })
        })
        await api.deleteAccount(id)
      },
      /** DEV ONLY: switch to any user without a password. */
      switchUser: async (userId) => {
        const u = await api.devLoginAs(userId)
        setUser(u)
        return u
      },
    }),
    [user, loading, refreshUser, navigate],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function useSession() {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>')
  return ctx
}
