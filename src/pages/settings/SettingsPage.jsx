import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { changePassword, updateSettings, updateUser } from '../../api'
import {
  Avatar,
  Button,
  Card,
  ConfirmDialog,
  Dropdown,
  Icon,
  PageHeader,
  PasswordField,
  SegmentedControl,
  Switch,
  TextField,
} from '../../components'
import { COFFEE_DURATIONS, DEFAULT_SETTINGS, ROLES, TIME_ZONES } from '../../constants'
import { useSession } from '../../context/SessionContext'
import { paths } from '../../routes'
import { formatTime, fullName } from '../../utils/format'
import { passwordError } from '../../utils/password'
import './Settings.css'

/** "Saving…" then "Saved" beside a section title, announced politely (F-I2). */
function SaveStatus({ state }) {
  return (
    <p className={`save-status save-status--${state || 'idle'}`} role="status">
      {state === 'saving' && 'Saving…'}
      {state === 'saved' && (
        <>
          <Icon name="check" size={14} />
          Saved
        </>
      )}
      {state === 'error' && (
        <>
          <Icon name="alert" size={14} />
          Couldn’t save. Try again.
        </>
      )}
    </p>
  )
}

function Section({ id, title, description, status, children, tone }) {
  return (
    <Card
      as="section"
      aria-labelledby={`${id}-title`}
      className={`settings-section ${tone ? `settings-section--${tone}` : ''}`.trim()}
    >
      <header className="settings-section__header">
        <div>
          <h2 id={`${id}-title`} className="settings-section__title">
            {title}
          </h2>
          {description && <p className="settings-section__description">{description}</p>}
        </div>
        {status !== undefined && <SaveStatus state={status} />}
      </header>
      {children}
    </Card>
  )
}

/** Change password (F-I1): current, new (with the live rules), and confirm. */
function ChangePasswordForm({ user }) {
  const empty = { current: '', next: '', confirm: '' }
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const [problem, setProblem] = useState('')
  const [done, setDone] = useState(false)
  const [saving, setSaving] = useState(false)
  const formRef = useRef(null)
  const focusInvalid = useRef(false)
  useEffect(() => {
    if (!focusInvalid.current) return
    focusInvalid.current = false
    formRef.current?.querySelector('[aria-invalid="true"]')?.focus()
  }, [errors])

  const set = (key) => (e) => {
    const value = e.target.value
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((errs) => ({ ...errs, [key]: undefined }))
    setDone(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = {
      current: form.current ? '' : 'Enter your current password',
      next: passwordError(form.next),
      confirm: form.confirm === form.next ? '' : 'The new passwords don’t match',
    }
    const found = Object.fromEntries(Object.entries(next).filter(([, m]) => m))
    setErrors(found)
    setProblem(Object.values(found)[0] ?? '')
    if (Object.keys(found).length) {
      focusInvalid.current = true
      return
    }
    setSaving(true)
    try {
      await changePassword(user.id, form.current, form.next)
      setForm(empty)
      setDone(true)
      setProblem('')
    } catch (err) {
      setProblem(err.message)
      if (err.status === 401) {
        setErrors({ current: err.message })
        focusInvalid.current = true
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <form ref={formRef} className="settings-form" onSubmit={handleSubmit} noValidate>
      {problem && (
        <p className="settings-alert" role="alert">
          <Icon name="alert" size={16} />
          <span>
            <strong>Password Error: </strong>
            {problem}
          </span>
        </p>
      )}
      {done && (
        <p className="settings-success" role="status">
          <Icon name="check" size={16} />
          Password updated
        </p>
      )}
      <PasswordField
        label="Current password"
        autoComplete="current-password"
        value={form.current}
        onChange={set('current')}
        error={errors.current}
        required
      />
      <div className="form-grid">
        <PasswordField
          label="New password"
          autoComplete="new-password"
          showRules
          value={form.next}
          onChange={set('next')}
          error={errors.next}
          required
        />
        <PasswordField
          label="Confirm new password"
          autoComplete="new-password"
          value={form.confirm}
          onChange={set('confirm')}
          error={errors.confirm}
          required
        />
      </div>
      <div>
        <Button type="submit" loading={saving}>
          Update password
        </Button>
      </div>
    </form>
  )
}

/**
 * /settings (D3 "Settings"): Edit Profile Here (F-E7), Change Password (F-I1),
 * preferences that save the moment they change (F-I2), and Delete Account
 * with a confirmation (F-I3).
 */
export default function SettingsPage() {
  const { user, deleteAccount } = useSession()
  const [settings, setSettings] = useState({ ...DEFAULT_SETTINGS, ...user.settings })
  const [status, setStatus] = useState({}) // section → 'saving' | 'saved' | 'error'
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const linkTimer = useRef(null)
  const isAlum = user.role === ROLES.ALUMNI

  // Alumni visibility is the same field the profile's Networking section
  // edits (profileVisibleToStudents), so the two can never disagree.
  const [visible, setVisible] = useState(
    isAlum ? user.profileVisibleToStudents !== false : settings.profileVisible,
  )
  const saveVisibility = async (on) => {
    setVisible(on)
    setStatus((s) => ({ ...s, privacy: 'saving' }))
    try {
      if (isAlum) await updateUser(user.id, { profileVisibleToStudents: on })
      else await updateSettings(user.id, { profileVisible: on })
      setStatus((s) => ({ ...s, privacy: 'saved' }))
    } catch {
      setStatus((s) => ({ ...s, privacy: 'error' }))
    }
  }

  const save = async (section, patch) => {
    setSettings((s) => ({ ...s, ...patch }))
    setStatus((s) => ({ ...s, [section]: 'saving' }))
    try {
      await updateSettings(user.id, patch)
      setStatus((s) => ({ ...s, [section]: 'saved' }))
    } catch {
      setStatus((s) => ({ ...s, [section]: 'error' }))
    }
  }
  // The link is typed, so wait for a pause before saving it.
  const saveLinkSoon = (value) => {
    setSettings((s) => ({ ...s, meetingLink: value }))
    clearTimeout(linkTimer.current)
    linkTimer.current = setTimeout(() => save('chats', { meetingLink: value.trim() }), 600)
  }
  useEffect(() => () => clearTimeout(linkTimer.current), [])

  const handleDelete = async () => {
    setDeleting(true)
    await deleteAccount({
      redirectTo: paths.login,
      state: { notice: 'Your account was deleted.' },
    })
  }

  const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const zoneOptions = [
    { value: '', label: `Automatic (${deviceZone.replaceAll('_', ' ')})` },
    ...TIME_ZONES,
  ]

  return (
    <div className="settings">
      <PageHeader title="Settings" subtitle="Your account, privacy, and how AlumNU looks." />

      <Section id="profile" title="Profile">
        <div className="settings-profile">
          <Avatar user={user} size="lg" />
          <div className="settings-profile__text">
            <p className="settings-profile__name">{fullName(user)}</p>
            <p className="text-sm text-muted">{user.email}</p>
          </div>
          <Link to={paths.myProfile} className="settings-profile__link">
            <Icon name="pencil" size={16} />
            Edit Profile Here
          </Link>
        </div>
      </Section>

      <Section
        id="privacy"
        title="Privacy"
        description="Choose who can find you."
        status={status.privacy}
      >
        <Switch
          label={isAlum ? 'Show my profile to students' : 'Show my profile to alumni'}
          description={
            isAlum
              ? 'When off, you won’t appear in student search or suggestions. People you already chat with can still message you.'
              : 'When off, alumni won’t see you when choosing who to invite to a coffee chat.'
          }
          checked={visible}
          onChange={saveVisibility}
        />
      </Section>

      <Section
        id="chats"
        title={isAlum ? 'Time and coffee chats' : 'Time'}
        description="Times across AlumNU are shown in this time zone."
        status={status.chats}
      >
        <div className="settings-fields">
          <Dropdown
            label="Time zone"
            options={zoneOptions}
            value={settings.timeZone}
            onChange={(timeZone) => save('chats', { timeZone })}
            hint={`It’s ${formatTime(new Date().toISOString())} for you right now.`}
          />
          {isAlum && (
            <>
              <SegmentedControl
                label="Default coffee chat length"
                hint="Used when you start a new invite. You can change it for each chat."
                options={COFFEE_DURATIONS.map((m) => ({ value: m, label: `${m} min` }))}
                value={settings.meetingLength}
                onChange={(meetingLength) => save('chats', { meetingLength })}
              />
              <TextField
                label="Default meeting link"
                type="url"
                inputMode="url"
                placeholder="https://zoom.us/j/…"
                hint="Filled in on new invites, e.g. your personal Zoom room."
                value={settings.meetingLink}
                onChange={(e) => saveLinkSoon(e.target.value)}
              />
            </>
          )}
        </div>
      </Section>

      <Section
        id="a11y"
        title="Accessibility"
        description="These apply on this account, on any device."
        status={status.a11y}
      >
        <div className="settings-fields">
          <Switch
            label="Reduce motion"
            description="Turns off sliding and fading animations."
            checked={settings.reduceMotion}
            onChange={(on) => save('a11y', { reduceMotion: on })}
          />
          <Switch
            label="Larger text"
            description="Makes all text about 12% bigger."
            checked={settings.largeText}
            onChange={(on) => save('a11y', { largeText: on })}
          />
        </div>
      </Section>

      <Section
        id="password"
        title="Change password"
        description="At least 8 characters, including a special character."
      >
        <ChangePasswordForm user={user} />
      </Section>

      <Section id="danger" title="Delete account" tone="danger">
        <div className="settings-danger">
          <p className="text-sm">
            Permanently deletes your profile, posts, messages, and coffee chats. This can’t be
            undone.
          </p>
          <Button variant="danger" onClick={() => setConfirmingDelete(true)}>
            Delete Account
          </Button>
        </div>
      </Section>

      <ConfirmDialog
        open={confirmingDelete}
        title="Delete account?"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmingDelete(false)}
      >
        Your profile, posts, messages, and coffee chats will be deleted for good, and you’ll be
        signed out.
      </ConfirmDialog>
    </div>
  )
}
