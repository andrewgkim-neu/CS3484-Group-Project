import { Button, TextArea, TextField } from '../../../components'

const EMPTY_POSITION = { company: '', title: '', startDate: '', endDate: '', description: '' }

/**
 * Editable list of positions (+ Add position / Remove), F-B5.
 *
 * Follows the handoff contract in the README: `value` (array) + `onChange(newArray)`.
 * TODO(Aidan/Lok Ye): once Aidan's onboarding has its own WorkHistoryFields,
 * keep just one of the two and share it.
 *
 * errors are keyed "entries.<index>.<field>", e.g. "entries.0.company".
 */
export default function WorkHistoryFields({ value = [], onChange, errors = {}, showDescription }) {
  const update = (index, patch) =>
    onChange(value.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)))
  const remove = (index) => onChange(value.filter((_, i) => i !== index))
  const add = () => onChange([...value, { ...EMPTY_POSITION }])
  const err = (index, field) => errors[`entries.${index}.${field}`]

  return (
    <div className="stack">
      {value.length === 0 && <p className="text-muted">No positions yet.</p>}
      {value.map((entry, index) => (
        <fieldset key={index} className="work-entry">
          <legend className="work-entry__legend">Position {index + 1}</legend>
          <div className="form-grid">
            <TextField
              label="Job title"
              required
              value={entry.title}
              onChange={(e) => update(index, { title: e.target.value })}
              error={err(index, 'title')}
            />
            <TextField
              label="Company"
              required
              value={entry.company}
              onChange={(e) => update(index, { company: e.target.value })}
              error={err(index, 'company')}
            />
            <TextField
              label="Start month"
              type="month"
              value={entry.startDate ?? ''}
              onChange={(e) => update(index, { startDate: e.target.value })}
            />
            <TextField
              label="End month"
              type="month"
              hint="Leave empty if you still work here"
              value={entry.endDate ?? ''}
              onChange={(e) => update(index, { endDate: e.target.value })}
              error={err(index, 'endDate')}
            />
          </div>
          {showDescription && (
            <TextArea
              label="What you did"
              rows={2}
              value={entry.description ?? ''}
              onChange={(e) => update(index, { description: e.target.value })}
            />
          )}
          <div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => remove(index)}
              aria-label={`Remove position ${index + 1}`}
            >
              Remove
            </Button>
          </div>
        </fieldset>
      ))}
      <div>
        <Button variant="secondary" size="sm" onClick={add}>
          + Add position
        </Button>
      </div>
    </div>
  )
}
