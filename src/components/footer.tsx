import React from 'react'
import { isResumePath } from '../routes'
import MarkerLink from './marker-link'

const Footer: React.FC = () => {
  const onResume = isResumePath()

  return (
    <footer className="footer">
      <hr className="separator" aria-hidden="true" data-enter />
      <div className="footer-content">
        <p data-enter>© Fernando Coelho 2026</p>
        <div className="social-links" data-enter>
          <MarkerLink className="link" href="mailto:nandoacoelho@gmail.com">
            Email
          </MarkerLink>
          <MarkerLink
            className="link"
            href="/resume"
            aria-current={onResume ? 'page' : undefined}
          >
            Résumé
          </MarkerLink>
          <MarkerLink
            className="link"
            href="https://github.com/omninando"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </MarkerLink>
          <MarkerLink
            className="link"
            href="https://codepen.io/nandocoelho/"
            target="_blank"
            rel="noopener noreferrer"
          >
            CodePen
          </MarkerLink>
          <MarkerLink
            className="link"
            href="https://www.behance.net/nandocoelho/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Behance
          </MarkerLink>
          <MarkerLink
            className="link"
            href="https://www.linkedin.com/in/nandocoelho"
            target="_blank"
            rel="noopener noreferrer"
          >
            LinkedIn
          </MarkerLink>
        </div>
      </div>
    </footer>
  )
}

export default Footer
