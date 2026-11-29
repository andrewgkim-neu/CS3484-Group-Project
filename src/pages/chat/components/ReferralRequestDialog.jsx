import { useEffect, useRef, useState } from 'react'
import { sendReferralRequest } from '../../../api'
import { Button, Dialog, FileInput, TextArea, TextField } from '../../../components'

const URL_PATTERN = /^https?:\/\/\S+\.\S+/i

function validate(form) {
  const errors = {
    company: form.company.trim() ? '' : 'Enter the company',
    role: form.role.trim() ? '' : 'Enter the role you’re applying for',
    jobLink:
      form.jobLink.trim() && !URL_PATTERN.test(form.jobLink.trim())
        ? 'Enter a full link, like https://careers.google.com/…'
        : '',
  }
  return Object.fromEntries(Object.entries(errors).filter(([, m]) => m))
}

/**
 * Student → alum referral request form (F-F8). Company and role are required.
 * It's pre-filled from the alum's company, the post the student came from,
 * and the resume on the student's profile, so most requests are one click.
 */
export default function ReferralRequestDialog({
  open,
  onClose,
  onSent,
  conversationId,
  student,
  alum,
  aboutPost,
}) {
  const initial = () => ({
    company: aboutPost?.company ?? alum.currentCompany ?? '',
    role: '',
    jobLink: '',
    resumeFileName: student.resume?.fileName ?? '',
    body: aboutPost ? `I saw your post “${aboutPost.title}” and would love a referral.` : '',
  })
  const [form, setForm] = useState(initial)
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [apiError, setApiError] = useState('')
  const formRef = useRef(null)
  const roleRef = useRef(null)
  const focusInvalid = useRef(false)

  useEffect(() => {
    if (open) {
      setForm(initial())
      setErrors({})
      setApiError('')
    }
    // Reset each time it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    if (!focusInvalid.current) return
    focusInvalid.current = false
    formRef.current?.querySelector('[aria-invalid="true"]')?.focus()
  }, [errors])

  const set = (key) => (e) => {
    const value = e.target.value
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((errs) => ({ ...errs, [key]: undefined }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = validate(form)
    setErrors(next)
    if (Object.keys(next).length) {
      focusInvalid.current = true
      return
    }
    setSending(true)
    setApiError('')
    try {
      await sendReferralRequest({ conversationId, senderId: student.id, ...form })
      onSent?.()
    } catch (err) {
      setApiError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="md"
      title={`Ask ${alum.firstName} for a referral`}
      description={`${alum.firstName} gets a request card in your chat and can accept or decline it.`}
      initialFocusRef={roleRef}
    >
      <form ref={formRef} className="referral-form" onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <TextField
            label="Company"
            required
            autoComplete="organization"
            value={form.company}
            onChange={set('company')}
            error={errors.company}
          />
          <TextField
            ref={roleRef}
            label="Role"
            required
            placeholder="e.g. Software Engineer Intern"
            value={form.role}
            onChange={set('role')}
            error={errors.role}
          />
        </div>
        <TextField
          label="Job posting link (optional)"
          type="url"
          inputMode="url"
          placeholder="https://"
          value={form.jobLink}
          onChange={set('jobLink')}
          error={errors.jobLink}
        />
        <FileInput
          label="Resume"
          accept=".pdf,.doc,.docx"
          hint={form.resumeFileName ? undefined : 'Optional, but it helps them refer you.'}
          fileName={form.resumeFileName}
          onFileSelect={(file) => setForm((f) => ({ ...f, resumeFileName: file.name }))}
          onRemove={() => setForm((f) => ({ ...f, resumeFileName: '' }))}
        />
        <TextArea
          label="Note (optional)"
          rows={3}
          value={form.body}
          onChange={set('body')}
          placeholder="Why you’re a good fit, and anything they should know."
        />
        {apiError && (
          <p className="field__error" role="alert">
            {apiError}
          </p>
        )}
        <div className="dialog__actions dialog__actions--inline">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={sending}>
            Send request
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
