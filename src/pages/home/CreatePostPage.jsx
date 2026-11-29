import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { createPost } from '../../api'
import {
  Breadcrumbs,
  Button,
  Card,
  ConfirmDialog,
  Dropdown,
  HOME_CRUMB,
  PageHeader,
  TagInput,
  TextArea,
  TextField,
} from '../../components'
import { POST_TYPES } from '../../constants'
import { useSession } from '../../context/SessionContext'
import { paths } from '../../routes'
import { daysUntil } from '../../utils/format'
import ReferralCard from './components/ReferralCard'
import './Home.css'
import './Post.css'

const OPENING_TYPES = ['referral', 'hiring']
const TYPE_HINTS = {
  referral: 'You’re willing to refer students for roles at your company.',
  hiring: 'Your team is hiring and you want students to apply.',
  advice: 'Tips or lessons for students. Not shown in Open Referrals.',
  event: 'A talk, info session, or meetup students can join.',
}

function validate(form) {
  const errors = {
    title: !form.title.trim()
      ? 'Give your post a title'
      : form.title.trim().length > 100
        ? 'Keep the title under 100 characters'
        : '',
    body: form.body.trim() ? '' : 'Describe the opportunity',
    applyBy: form.applyBy && daysUntil(form.applyBy) < 0 ? 'Pick today or a later date' : '',
  }
  return Object.fromEntries(Object.entries(errors).filter(([, m]) => m))
}

/**
 * /posts/new (alumni only, F-C7): share a referral, hiring, advice, or event post.
 * A live preview shows exactly how it will look in students' Open Referrals,
 * so there are no surprises (feedback; Norman's gulf of evaluation).
 */
export default function CreatePostPage() {
  const { user } = useSession()
  const navigate = useNavigate()
  const empty = {
    type: 'referral',
    title: '',
    company: user.currentCompany ?? '',
    applyBy: '',
    body: '',
    tags: [],
  }
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [confirmingCancel, setConfirmingCancel] = useState(false)
  const formRef = useRef(null)
  const focusInvalid = useRef(false)
  // After a failed Publish, move focus to the first field with a problem.
  useEffect(() => {
    if (!focusInvalid.current) return
    focusInvalid.current = false
    formRef.current?.querySelector('[aria-invalid="true"]')?.focus()
  }, [errors])

  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }
  const isOpening = OPENING_TYPES.includes(form.type)
  const dirty = JSON.stringify(form) !== JSON.stringify(empty)

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = validate(form)
    setErrors(next)
    if (Object.keys(next).length) {
      focusInvalid.current = true
      return
    }
    setSaving(true)
    const post = await createPost({
      authorId: user.id,
      ...form,
      applyBy: isOpening ? form.applyBy : '',
    })
    navigate(paths.post(post.id), { replace: true })
  }

  const preview = {
    id: 'preview',
    ...form,
    title: form.title || 'Your post title',
    body: form.body || 'Your description will appear here.',
    applyBy: isOpening ? form.applyBy : '',
    author: user,
  }

  return (
    <div className="create-post">
      <Breadcrumbs items={[HOME_CRUMB, { label: 'New post' }]} />
      <PageHeader
        title="New post"
        subtitle="Share an opportunity or advice with Northeastern students."
      />
      <div className="create-post__layout">
        <Card
          as="form"
          ref={formRef}
          className="create-post__form"
          onSubmit={handleSubmit}
          noValidate
        >
          <Dropdown
            label="Post type"
            options={POST_TYPES}
            value={form.type}
            onChange={set('type')}
            hint={TYPE_HINTS[form.type]}
          />
          <TextField
            label="Title"
            required
            maxLength={120}
            placeholder="e.g. Open to referrals for Summer 2027 SWE interns"
            value={form.title}
            onChange={(e) => set('title')(e.target.value)}
            error={errors.title}
          />
          <div className="form-grid">
            <TextField
              label="Company"
              autoComplete="organization"
              value={form.company}
              onChange={(e) => set('company')(e.target.value)}
            />
            {isOpening && (
              <TextField
                label="Apply by (optional)"
                type="date"
                value={form.applyBy}
                onChange={(e) => set('applyBy')(e.target.value)}
                error={errors.applyBy}
              />
            )}
          </div>
          <TextArea
            label="Description"
            required
            rows={5}
            placeholder="Who should reach out, what to send you, and anything else students should know."
            value={form.body}
            onChange={(e) => set('body')(e.target.value)}
            error={errors.body}
          />
          <TagInput
            label="Topics"
            value={form.tags}
            onChange={set('tags')}
            placeholder="e.g. Software Engineering"
          />
          <div className="create-post__actions">
            <Button
              variant="secondary"
              onClick={() => (dirty ? setConfirmingCancel(true) : navigate(paths.home))}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Publish post
            </Button>
          </div>
        </Card>

        <aside className="create-post__preview" aria-label="Preview">
          <h2 className="create-post__preview-title">Preview</h2>
          <p className="text-sm text-muted">
            {isOpening
              ? 'How students will see it in Open Referrals on their Home page.'
              : 'Only referral and hiring posts appear in students’ Open Referrals.'}
          </p>
          <div className="create-post__preview-card" inert>
            <ReferralCard post={preview} />
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmingCancel}
        title="Discard this post?"
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        onConfirm={() => navigate(paths.home)}
        onCancel={() => setConfirmingCancel(false)}
      >
        What you’ve written so far will be lost.
      </ConfirmDialog>
    </div>
  )
}
