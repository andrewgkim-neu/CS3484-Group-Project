import { LINK_PLATFORMS } from '../../constants'
import Button from '../Button/Button'
import Icon from '../Icon/Icon'
import Dropdown from './Dropdown'
import TextField from './TextField'

/**
 * A list of links, each a Platform dropdown + URL (F-B7: prototype testers
 * didn't understand "Type", so it's "Platform" with examples), plus
 * "+ Add a link". Each platform can be used once.
 *
 * value: [{ platform: 'linkedin', url: 'https://…' }]
 * errors: { 'links.0': 'Enter a full link…' }
 */
export default function LinkListField({ value = [], onChange, errors = {} }) {
  const update = (index, patch) =>
    onChange(value.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  const remove = (index) => onChange(value.filter((_, i) => i !== index))
  const unused = LINK_PLATFORMS.filter((p) => !value.some((row) => row.platform === p.value))
  const add = () => onChange([...value, { platform: unused[0]?.value ?? 'other', url: '' }])

  return (
    <div className="link-list">
      {value.map((row, index) => {
        const platform = LINK_PLATFORMS.find((p) => p.value === row.platform)
        // Each row may keep its own platform, but not pick one another row uses.
        const options = LINK_PLATFORMS.filter(
          (p) => p.value === row.platform || !value.some((r) => r.platform === p.value),
        )
        return (
          <fieldset key={index} className="link-list__row">
            <legend className="visually-hidden">Link {index + 1}</legend>
            <Dropdown
              label="Platform"
              options={options}
              value={row.platform}
              onChange={(next) => update(index, { platform: next })}
              className="link-list__platform"
            />
            <TextField
              label="URL"
              type="url"
              inputMode="url"
              autoComplete="url"
              placeholder={platform?.placeholder ?? 'https://'}
              value={row.url}
              onChange={(e) => update(index, { url: e.target.value })}
              error={errors[`links.${index}`]}
              className="link-list__url"
            />
            <button
              type="button"
              className="link-list__remove"
              onClick={() => remove(index)}
              aria-label={`Remove ${platform?.label ?? 'link'} link`}
            >
              <Icon name="close" size={16} />
            </button>
          </fieldset>
        )
      })}
      {unused.length > 0 && (
        <div>
          <Button variant="secondary" size="sm" onClick={add}>
            + Add a link
          </Button>
        </div>
      )}
    </div>
  )
}
