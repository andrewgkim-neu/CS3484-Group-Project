import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Icon } from '../../components'
import { paths } from '../../routes'
import './SearchPage.css'

/**
 * The "Search" box on the student Home page (Final Prototype; Diagram 2:
 * Home → Search → Search Results). Submitting opens the results view with the
 * text as the keyword: /search?q=… (requirement F-C5).
 *
 * Handoff (Lok Ye → Kevin): drop <HomeSearchBar /> wherever it belongs on the
 * real Home page. It needs no props.
 */
export default function HomeSearchBar() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  const handleSubmit = (e) => {
    e.preventDefault()
    const q = query.trim()
    navigate(q ? `${paths.search}?q=${encodeURIComponent(q)}` : paths.search)
  }

  return (
    <form className="home-search" role="search" aria-label="Search alumni" onSubmit={handleSubmit}>
      <label htmlFor="home-search-input" className="home-search__label">
        Search alumni
      </label>
      <div className="home-search__row">
        <span className="home-search__icon">
          <Icon name="search" size={18} />
        </span>
        <input
          id="home-search-input"
          className="input home-search__input"
          type="search"
          placeholder="Name, company, role, or skill"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Button type="submit">Search</Button>
      </div>
    </form>
  )
}
