import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { useSession } from '../../context/SessionContext'
import { paths } from '../../routes'
import { ConfirmDialog } from '../../components'
import ProfileHero from './components/ProfileHero'
import ProfileSection from './components/ProfileSection'
import SectionForm from './components/SectionForm'
import { sectionsFor, sectionTitle } from './sections'
import { useSectionEditor } from './useSectionEditor'
import './Profile.css'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

/**
 * /me: your own profile. Every section has a visible "Edit <Section>" button
 * that turns just that section into a form (F-E6, F-E8). One section is
 * edited at a time; leaving with unsaved changes asks first (F-E10).
 *
 * `initialSectionId` opens a section for editing right away (used by /me/edit).
 */
export default function MyProfilePage({ initialSectionId }) {
  const { user } = useSession()
  const editor = useSectionEditor(user)
  useDocumentTitle('My Profile')
  const sections = sectionsFor(user)
  const editingSection = sections.find((s) => s.id === editor.editingId)

  // /me/edit: open the requested section once, on first render.
  const { start } = editor
  const openedInitial = useRef(false)
  useEffect(() => {
    if (openedInitial.current || !initialSectionId) return
    openedInitial.current = true
    const section = sections.find((s) => s.id === initialSectionId)
    if (section) start(section)
  }, [initialSectionId, sections, start])

  // When a form closes (saved or cancelled), put focus back on its Edit button.
  const lastEditedId = useRef(null)
  useEffect(() => {
    if (editor.editingId) {
      lastEditedId.current = editor.editingId
    } else if (lastEditedId.current) {
      document.getElementById(`edit-${lastEditedId.current}`)?.focus()
      lastEditedId.current = null
    }
  }, [editor.editingId])

  function renderSection(section) {
    const title = sectionTitle(section, user)
    const isEditing = editor.editingId === section.id
    return (
      <ProfileSection
        key={section.id}
        id={section.id}
        title={title}
        icon={section.icon}
        // The section being edited hides its own Edit button; the others
        // are disabled until you save or cancel (one section at a time).
        onEdit={isEditing ? undefined : () => editor.start(section)}
        editDisabled={editor.editingId !== null}
        status={editor.savedId === section.id ? 'Saved' : ''}
      >
        {isEditing ? (
          <SectionForm
            title={title}
            errors={editor.errors}
            saving={editor.saving}
            onSave={editor.save}
            onCancel={editor.requestCancel}
          >
            <section.Fields
              draft={editor.draft}
              onChange={editor.change}
              errors={editor.errors}
              role={user.role}
            />
          </SectionForm>
        ) : (
          <section.View user={user} isOwn />
        )}
      </ProfileSection>
    )
  }

  return (
    <div className="profile-page">
      <ProfileHero user={user}>
        <p className="profile-hero__note">
          This is your profile. Use the Edit buttons to update any section.{' '}
          <Link to={paths.profile(user.id)} state={{ preview: true }}>
            See how others view your profile
          </Link>
        </p>
      </ProfileHero>

      {/* Two columns of cards, as in the Final Prototype; one column on phones. */}
      <div className="profile-columns">
        {['left', 'right'].map((column) => (
          <div key={column} className="profile-columns__column">
            {sections.filter((s) => s.column === column).map(renderSection)}
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={editor.confirmingDiscard}
        title="Discard changes?"
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        onConfirm={editor.discard}
        onCancel={editor.keepEditing}
      >
        {editingSection
          ? `Your changes to ${sectionTitle(editingSection, user)} haven’t been saved.`
          : null}
      </ConfirmDialog>
    </div>
  )
}
