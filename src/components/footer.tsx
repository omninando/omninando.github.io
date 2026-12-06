import React from 'react'
import { isResumePath } from '../routes'
import HomeLink from './home-link'

const Footer: React.FC = () => {
  if (!isResumePath()) return null

  return (
    <footer className="footer">
      <p className="footer-home" data-enter>
        <HomeLink />
      </p>
    </footer>
  )
}

export default Footer
