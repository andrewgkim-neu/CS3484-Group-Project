// Names the browser tab after the page (IR12), e.g. "Messages · AlumNU".
//
//   useDocumentTitle('Messages')
//
// PageHeader calls this for you; pages without a PageHeader call it directly.

import { useEffect } from 'react'
import { APP_NAME } from '../constants'

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME
  }, [title])
}
