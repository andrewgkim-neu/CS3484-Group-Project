import { useRef, useState } from 'react'
import Icon from '../Icon/Icon'
import Field from './Field'

function extensionOf(name = '') {
  const dot = name.lastIndexOf('.')
  return dot === -1 ? '' : name.slice(dot + 1).toUpperCase()
}

/**
 * File upload area (e.g. a resume). Files aren't really uploaded anywhere;
 * store the file name in your data instead.
 *
 * <FileInput label="Resume" accept=".pdf" hint="PDF, 5 MB max"
 *            fileName={resume?.fileName}
 *            onFileSelect={(file) => setResume({ fileName: file.name, uploadedAt: new Date().toISOString() })}
 *            onRemove={() => setResume(null)} />
 *
 * Empty: a drop zone ("Drag your file here, or browse"). With a file: a card
 * with the file's name and type, plus Replace and (if onRemove) Remove.
 * The real <input type="file"> stays in the page, visually hidden, so it
 * keeps its label, takes keyboard focus (Space/Enter opens the picker), and
 * works with screen readers; the zone shows its focus ring.
 */
export default function FileInput({
  label,
  hint,
  error,
  required,
  className,
  fileName,
  onFileSelect,
  onRemove,
  accept,
  ...props
}) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const browse = () => inputRef.current?.click()

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) onFileSelect?.(file)
  }

  return (
    <Field label={label} hint={hint} error={error} required={required} className={className}>
      {(fieldProps) => (
        <div
          className={[
            'file-drop',
            dragging && 'file-drop--dragging',
            fileName && 'file-drop--has-file',
            error && 'file-drop--error',
          ]
            .filter(Boolean)
            .join(' ')}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false)
          }}
          onDrop={handleDrop}
        >
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            className="file-drop__native"
            {...fieldProps}
            {...props}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) onFileSelect?.(file)
              e.target.value = '' // so picking the same file again still fires
            }}
          />

          {fileName ? (
            <div className="file-drop__file">
              <span className="file-drop__thumb" aria-hidden="true">
                <Icon name="file" size={20} />
                <span className="file-drop__ext">{extensionOf(fileName) || 'FILE'}</span>
              </span>
              <span className="file-drop__info">
                <span className="file-drop__name">
                  <span className="visually-hidden">Current file: </span>
                  {fileName}
                </span>
                <span className="file-drop__status">
                  <Icon name="check" size={14} />
                  Attached
                </span>
              </span>
              <span className="file-drop__actions">
                <button type="button" className="file-drop__action" onClick={browse} tabIndex={-1}>
                  Replace
                </button>
                {onRemove && (
                  <button
                    type="button"
                    className="file-drop__action file-drop__action--remove"
                    onClick={onRemove}
                    aria-label={`Remove ${fileName}`}
                  >
                    <Icon name="close" size={16} />
                  </button>
                )}
              </span>
            </div>
          ) : (
            // Mouse users click anywhere in the zone; keyboard users reach the
            // input itself, so this div doesn't need to be focusable.
            <div className="file-drop__zone" onClick={browse} aria-hidden="true">
              <span className="file-drop__icon">
                <Icon name="upload" size={22} />
              </span>
              <span className="file-drop__title">
                {dragging ? (
                  'Drop to upload'
                ) : (
                  <>
                    Drag your file here, or <span className="file-drop__browse">browse</span>
                  </>
                )}
              </span>
              {accept && (
                <span className="file-drop__types">
                  {accept
                    .split(',')
                    .filter((t) => t.startsWith('.'))
                    .map((t) => t.slice(1).toUpperCase())
                    .join(', ')}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </Field>
  )
}
