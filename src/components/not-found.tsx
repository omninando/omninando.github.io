import { useEffect } from 'react'
import { armHoverSound } from '../helpers/hover-sound'
import HomeLink from './home-link'
import ThemeToggle from './theme-toggle'

export default function NotFoundPage() {
  useEffect(() => {
    armHoverSound()
  }, [])

  useEffect(() => {
    const previous = document.title
    document.title = 'Not found — Fernando Coelho'
    return () => {
      document.title = previous
    }
  }, [])

  return (
    <div className="page">
      <main>
        <div className="intro-heading">
          <p className="not-found-home">
            <HomeLink />
          </p>
          <ThemeToggle />
        </div>
        <h1 className="not-found-title">
          <span className="not-found-code">404</span> this is not the page
          you're looking for
        </h1>
      </main>
    </div>
  )
}
