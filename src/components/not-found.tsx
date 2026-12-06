import { useEffect } from 'react'
import { armHoverSound } from '../helpers/hover-sound'
import { staggerEntrance } from '../helpers/stagger-entrance'
import MarkerLink from './marker-link'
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
    <div className="not-found" ref={staggerEntrance}>
      <div className="not-found-bar" data-enter>
        <p className="not-found-home">
          <MarkerLink href="/">Home</MarkerLink>
        </p>
        <ThemeToggle />
      </div>
      <main className="not-found-main">
        <p className="not-found-code" data-enter>
          404
        </p>
        <h1 className="not-found-title" data-enter>
          this is not the page you're looking for
        </h1>
      </main>
    </div>
  )
}
