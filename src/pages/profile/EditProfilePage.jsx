import MyProfilePage from './MyProfilePage'

/**
 * /me/edit: My Profile with the Personal Info section already open for editing.
 * This is the target for "Edit Profile Here" in Settings (F-E7).
 *
 * Editing happens inline, one section at a time (Diagram 3, "Edit Overlay"),
 * so this is the same page with a section pre-opened, not a separate form.
 */
export default function EditProfilePage() {
  return <MyProfilePage initialSectionId="personal" />
}
