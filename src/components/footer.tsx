import React from 'react'
import { isResumePath } from '../routes'
import MarkerLink from './marker-link'

const Footer: React.FC = () => {
  const onResume = isResumePath()

  return (
    <footer className="footer">
      <p data-enter>© Fernando Coelho 2026</p>
      {onResume ? (
        <p className="footer-home" data-enter>
          <MarkerLink href="/">Home</MarkerLink>
        </p>
      ) : null}
    </footer>
  )
}

export default Footer
