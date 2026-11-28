import { Placeholder } from '../../components'
import HomeSearchBar from '../search/HomeSearchBar'

export default function StudentHomePage() {
  return (
    <Placeholder
      title="Student home"
      owner="Kevin"
      todo={['Suggested alumni (getSuggestedAlumni)', 'Feed of alumni posts (getPosts)']}
    >
      {/* Lok Ye: the prototype's "Search" on Home (F-C5). Kevin, move this
          wherever it fits on the real page; it opens /search?q=… */}
      <HomeSearchBar />
    </Placeholder>
  )
}
