// Edit forms for each profile section. Every form gets:
//   draft    – the values being edited
//   onChange – call with the fields that changed, e.g. onChange({ bio: '…' })
//   errors   – { [field]: message } from the section's validate()
//   role     – 'student' | 'alumni'
//
// They reuse the shared form inputs (TextField, Dropdown, TagInput, …) so labels,
// hints, and error messages are wired up for screen readers (IR3, IR6).

import {
  Button,
  Checkbox,
  FileInput,
  Dropdown,
  TagInput,
  TextArea,
  TextField,
} from '../../../components'
import { MAJORS, NETWORKING_STATUSES, ROLES } from '../../../constants'
import RadioGroup from '../components/RadioGroup'
import { NETWORKING_DESCRIPTIONS } from './networking'
import { resumeFile } from './validation'
import WorkHistoryFields from './WorkHistoryFields'

const text = (onChange, key) => (e) => onChange({ [key]: e.target.value })

export function PersonalInfoFields({ draft, onChange, errors, role }) {
  return (
    <div className="stack">
      <div className="form-grid">
        <TextField
          label="First name"
          required
          value={draft.firstName}
          onChange={text(onChange, 'firstName')}
          error={errors.firstName}
          autoComplete="given-name"
        />
        <TextField
          label="Last name"
          required
          value={draft.lastName}
          onChange={text(onChange, 'lastName')}
          error={errors.lastName}
          autoComplete="family-name"
        />
        <TextField
          label="Pronouns"
          placeholder="Optional, e.g. she/her"
          value={draft.pronouns}
          onChange={text(onChange, 'pronouns')}
        />
        {role === ROLES.ALUMNI && (
          <TextField
            label="Location"
            autoComplete="address-level2"
            placeholder="City, or Remote"
            value={draft.location}
            onChange={text(onChange, 'location')}
          />
        )}
      </div>
      <TextArea
        label="Bio"
        hint="A sentence or two about you and what you're looking for"
        value={draft.bio}
        onChange={text(onChange, 'bio')}
      />
    </div>
  )
}

export function EducationFields({ draft, onChange, errors, role }) {
  const isAlum = role === ROLES.ALUMNI
  const otherMajors = MAJORS.filter((m) => m !== draft.major)
  return (
    <div className="form-grid">
      <Dropdown
        label="Major"
        required
        options={MAJORS}
        placeholder="Choose a major"
        value={draft.major}
        onChange={(major) => onChange({ major })}
        error={errors.major}
      />
      {isAlum ? (
        <Dropdown
          label="Second major (optional)"
          options={otherMajors}
          placeholder="None"
          value={draft.secondMajor}
          onChange={(secondMajor) => onChange({ secondMajor })}
        />
      ) : (
        <Dropdown
          label="Minor"
          options={otherMajors}
          placeholder="None"
          value={draft.minor}
          onChange={(minor) => onChange({ minor })}
        />
      )}
      <TextField
        label="Graduation year"
        required
        inputMode="numeric"
        maxLength={4}
        value={draft.gradYear}
        onChange={text(onChange, 'gradYear')}
        error={errors.gradYear}
      />
    </div>
  )
}

export function CurrentRoleFields({ draft, onChange, errors }) {
  return (
    <div className="form-grid">
      <TextField
        label="Job title"
        required
        value={draft.currentTitle}
        onChange={text(onChange, 'currentTitle')}
        error={errors.currentTitle}
      />
      <TextField
        label="Company"
        required
        value={draft.currentCompany}
        onChange={text(onChange, 'currentCompany')}
        error={errors.currentCompany}
      />
    </div>
  )
}

export function WorkHistorySectionFields({ draft, onChange, errors, role }) {
  return (
    <WorkHistoryFields
      value={draft.entries}
      onChange={(entries) => onChange({ entries })}
      errors={errors}
      showDescription={role === ROLES.STUDENT}
    />
  )
}

export function CareerGoalsFields({ draft, onChange }) {
  return (
    <div className="stack">
      <TagInput
        label="Target companies"
        variant="company"
        value={draft.targetCompanies}
        onChange={(targetCompanies) => onChange({ targetCompanies })}
        placeholder="e.g. HubSpot"
      />
      <TagInput
        label="Target roles"
        variant="default"
        value={draft.targetRoles}
        onChange={(targetRoles) => onChange({ targetRoles })}
        placeholder="e.g. Software Engineer"
      />
    </div>
  )
}

export function SkillsFields({ draft, onChange }) {
  return (
    <TagInput
      label="Skills"
      value={draft.skills}
      onChange={(skills) => onChange({ skills })}
      placeholder="e.g. Python"
    />
  )
}

export function NetworkingFields({ draft, onChange, errors }) {
  return (
    <div className="stack">
      <RadioGroup
        legend="Networking status"
        name="networkingStatus"
        required
        value={draft.networkingStatus}
        onChange={(networkingStatus) => onChange({ networkingStatus })}
        error={errors.networkingStatus}
        options={NETWORKING_STATUSES.map((s) => ({
          value: s.value,
          label: s.label,
          description: NETWORKING_DESCRIPTIONS[s.value],
        }))}
      />
      <Checkbox
        label="Students can view my profile"
        checked={draft.profileVisibleToStudents}
        onChange={(e) => onChange({ profileVisibleToStudents: e.target.checked })}
      />
    </div>
  )
}

export function LinksFields({ draft, onChange, errors, role }) {
  const isStudent = role === ROLES.STUDENT
  return (
    <div className="stack">
      {isStudent && (
        <div className="stack-sm">
          <FileInput
            label="Resume"
            hint="PDF, 5 MB max"
            accept=".pdf,application/pdf"
            fileName={draft.resume?.fileName}
            error={draft.resumeProblem || errors.resume}
            onFileSelect={(file) => {
              const problem = resumeFile(file)
              onChange(
                problem
                  ? { resumeProblem: problem }
                  : {
                      resumeProblem: '',
                      resume: { fileName: file.name, uploadedAt: new Date().toISOString() },
                    },
              )
            }}
          />
          {draft.resume && (
            <div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onChange({ resume: null, resumeProblem: '' })}
              >
                Remove resume
              </Button>
            </div>
          )}
        </div>
      )}
      <div className="form-grid">
        <TextField
          label="LinkedIn"
          type="url"
          autoComplete="url"
          placeholder="https://linkedin.com/in/you"
          value={draft.linkedin}
          onChange={text(onChange, 'linkedin')}
          error={errors.linkedin}
        />
        <TextField
          label="GitHub"
          type="url"
          autoComplete="url"
          placeholder="https://github.com/you"
          value={draft.github}
          onChange={text(onChange, 'github')}
          error={errors.github}
        />
        {!isStudent && (
          <TextField
            label="Website"
            type="url"
            autoComplete="url"
            placeholder="https://"
            value={draft.website}
            onChange={text(onChange, 'website')}
            error={errors.website}
          />
        )}
      </div>
    </div>
  )
}
