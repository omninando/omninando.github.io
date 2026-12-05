import React from 'react'
import { isResumePath } from '../routes'
import MarkerLink from './marker-link'

const Footer: React.FC = () => {
  if (!isResumePath()) return null

  return (
    <footer className="footer">
      <p className="footer-home" data-enter>
        <MarkerLink href="/">Home</MarkerLink>
      </p>
    </footer>
  )
}

export default Footer
