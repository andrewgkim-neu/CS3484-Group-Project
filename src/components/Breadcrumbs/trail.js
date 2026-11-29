import { paths } from '../../routes'

export const HOME_CRUMB = { label: 'Home', to: paths.home, icon: 'home' }

/**
 * The crumb for the page that linked here, if the link passed
 * `state={{ from: { label, to } }}`; otherwise `fallback`.
 */
export function crumbFrom(location, fallback) {
  const from = location.state?.from
  return from?.label && from?.to ? from : fallback
}
