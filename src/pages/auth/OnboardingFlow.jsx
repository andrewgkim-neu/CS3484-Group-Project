import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { completeOnboarding } from '../../api'
import { Button, Card, Stepper } from '../../components'
import { useSession } from '../../context/SessionContext'
import { onboardingPathFor, paths } from '../../routes'
import { SECTIONS, sectionTitle } from '../profile/sections'
import './Auth.css'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

const sectionById = (id) => SECTIONS.find((s) => s.id === id)

/**
 * A multi-step onboarding form (Diagram 1, Student / Alumni Sign-up).
 *
 * Each step is a list of profile sections, the same ones My Profile edits,
 * so onboarding and editing always ask for the same things in the same way
 * (lecture 16: "use the same format for similar interactions").
 *
 *   F-B1 Back keeps everything you entered
 *   F-B2 Next with a missing required field stays put and shows why
 *   F-B3 / F-B4 Finish saves it all and opens Home
 *
 * steps: [{ title: 'Education', sections: ['education'] }]
 */
export default function OnboardingFlow({ role, steps, intro }) {
  const { user, refreshUser } = useSession()
  const navigate = useNavigate()
  const [stepIndex, setStepIndex] = useState(0)
  const [drafts, setDrafts] = useState(() =>
    Object.fromEntries(
      steps.flatMap((s) => s.sections).map((id) => [id, sectionById(id).pick(user)]),
    ),
  )
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const formRef = useRef(null)
  const headingRef = useRef(null)
  const focusInvalid = useRef(false)

  // New step: start at its heading. Failed Next: jump to the first problem.
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    headingRef.current?.focus()
  }, [stepIndex])
  useEffect(() => {
    if (!focusInvalid.current) return
    focusInvalid.current = false
    formRef.current?.querySelector('[aria-invalid="true"]')?.focus()
  }, [errors])

  useDocumentTitle(steps[stepIndex]?.title)

  if (user.role !== role) return <Navigate to={onboardingPathFor(user.role)} replace />
  if (user.onboarded) return <Navigate to={paths.home} replace />

  const step = steps[stepIndex]
  const isLast = stepIndex === steps.length - 1

  const validateStep = () => {
    const stepErrors = Object.fromEntries(
      step.sections
        .map((id) => [id, sectionById(id).validate(drafts[id])])
        .filter(([, e]) => Object.keys(e).length),
    )
    setErrors(stepErrors)
    focusInvalid.current = Object.keys(stepErrors).length > 0
    return Object.keys(stepErrors).length === 0
  }

  const change = (id) => (patch) => {
    setDrafts((d) => ({ ...d, [id]: { ...d[id], ...patch } }))
    setErrors((e) => (e[id] ? { ...e, [id]: undefined } : e))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validateStep()) return
    if (!isLast) {
      setStepIndex((i) => i + 1)
      return
    }
    setSaving(true)
    const patch = Object.assign(
      {},
      ...Object.entries(drafts).map(([id, draft]) => sectionById(id).toPatch(draft, user)),
    )
    await completeOnboarding(user.id, patch)
    await refreshUser()
    navigate(paths.home, { replace: true })
  }

  return (
    <div className="onboarding">
      <header className="onboarding__header">
        <h1 ref={headingRef} tabIndex={-1} className="onboarding__title">
          {step.title}
        </h1>
        <p className="onboarding__subtitle">{step.intro ?? intro}</p>
      </header>
      <Stepper steps={steps.map((s) => s.title)} current={stepIndex} label="Sign-up progress" />

      <Card as="form" ref={formRef} className="onboarding__card" onSubmit={handleSubmit} noValidate>
        {step.sections.map((id) => {
          const section = sectionById(id)
          const Fields = section.Fields
          const fields = (
            <Fields
              draft={drafts[id]}
              onChange={change(id)}
              errors={errors[id] ?? {}}
              role={user.role}
            />
          )
          if (step.sections.length === 1) return <div key={id}>{fields}</div>
          return (
            <section key={id} className="onboarding__group" aria-labelledby={`group-${id}`}>
              <h2 id={`group-${id}`} className="onboarding__group-title">
                {sectionTitle(section, user)}
              </h2>
              {fields}
            </section>
          )
        })}

        <div className="onboarding__actions">
          {stepIndex > 0 ? (
            <Button variant="secondary" onClick={() => setStepIndex((i) => i - 1)}>
              ← Back
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" loading={saving}>
            {isLast ? 'Finish' : 'Next'}
          </Button>
        </div>
      </Card>
    </div>
  )
}
