import { useEffect, useRef } from 'react'
import { useSession } from '../../context/SessionContext'
import { paths } from '../../routes'
import { Button } from '../../components'
import ConfirmDialog from './components/ConfirmDialog'
import ProfileHero from './components/ProfileHero'
import ProfileSection from './components/ProfileSection'
import SectionForm from './components/SectionForm'
import { sectionsFor, sectionTitle } from './sections'
import { useSectionEditor } from './useSectionEditor'
import './Profile.css'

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

  return (
    <div className="profile-page">
      <ProfileHero
        user={user}
        actions={
          <Button variant="ghost" size="sm" to={paths.profile(user.id)} state={{ preview: true }}>
            See how others view your profile
          </Button>
        }
      >
        <p className="text-sm text-muted">
          This is your profile. Use the Edit buttons to update any section.
        </p>
      </ProfileHero>

      {sections.map((section) => {
        const title = sectionTitle(section, user)
        const isEditing = editor.editingId === section.id
        return (
          <ProfileSection
            key={section.id}
            id={section.id}
            title={title}
            onEdit={() => editor.start(section)}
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
      })}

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
