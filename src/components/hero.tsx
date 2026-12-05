import React from 'react'
import MarkerLink from './marker-link'
import ThemeToggle from './theme-toggle'

const Hero: React.FC = () => {
  return (
    <section className="intro">
      <div className="intro-heading" data-enter>
        <h1 className="name">Fernando Coelho</h1>
        <ThemeToggle />
      </div>
      <div className="bio">
        <p data-enter>
          Olá. I&apos;m a Brazilian design systems engineer in Stockholm,
          building the product UI at{' '}
          <MarkerLink href="https://www.legora.com" target="_blank" rel="noreferrer">
            Legora
          </MarkerLink>
          , an agentic operating system for legal work.
        </p>
        <p data-enter>
          I am very passionate about accessibility and consistency of design
          intent.
        </p>
        <p data-enter>
          Before this I spent three years at{' '}
          <MarkerLink href="https://www.typeform.com" target="_blank" rel="noreferrer">
            Typeform
          </MarkerLink>{' '}
          in Barcelona, on the design system and, earlier, on experiments that
          helped people get further with their forms. I also shipped in-store
          payments with the{' '}
          <MarkerLink href="https://www.klarna.com/" target="_blank" rel="noreferrer">
            Klarna
          </MarkerLink>{' '}
          app, checkout at{' '}
          <MarkerLink href="https://www.vtex.com" target="_blank" rel="noreferrer">
            VTEX
          </MarkerLink>
          , and client products at{' '}
          <MarkerLink href="https://www.hugeinc.com" target="_blank" rel="noreferrer">
            Huge
          </MarkerLink>
          .
        </p>
        <p className="reach" data-enter>
          Reach me at{' '}
          <MarkerLink href="mailto:nandoacoelho@gmail.com">
            nandoacoelho@gmail.com
          </MarkerLink>
          , on{' '}
          <MarkerLink
            href="https://www.linkedin.com/in/nandocoelho"
            target="_blank"
            rel="noreferrer"
          >
            LinkedIn
          </MarkerLink>
          , on{' '}
          <MarkerLink href="https://x.com/omninando" target="_blank" rel="noreferrer">
            X
          </MarkerLink>
          , or on{' '}
          <MarkerLink
            href="https://github.com/omninando"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </MarkerLink>
          .
        </p>
      </div>
      <hr className="separator intro-rule" data-enter />
    </section>
  )
}

export default Hero
