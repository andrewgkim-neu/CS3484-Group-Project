import { ErrorMessage, Spinner } from '../../../components'

/**
 * Shows a spinner while `loading`, the error (with Try again) if the request
 * failed, and otherwise `children`. Keeps each Home section independent, so
 * one slow or failed request doesn't blank the whole page.
 */
export default function Loadable({ loading, error, onRetry, label, children }) {
  if (loading) return <Spinner label={label} />
  if (error) return <ErrorMessage error={error} onRetry={onRetry} />
  return children
}
