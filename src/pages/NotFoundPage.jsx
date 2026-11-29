import { Button, EmptyState } from '../components'
import { paths } from '../routes'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export default function NotFoundPage() {
  useDocumentTitle('Page not found')
  return (
    <EmptyState
      title="Page not found"
      headingLevel={1}
      action={<Button to={paths.landing}>Go home</Button>}
    >
      The page you were looking for doesn&rsquo;t exist.
    </EmptyState>
  )
}
