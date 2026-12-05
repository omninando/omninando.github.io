import React, { useState } from 'react'
import { playHoverSound } from '../helpers/hover-sound'
import { staggerEntrance } from '../helpers/stagger-entrance'
import MarkerLink from './marker-link'

interface Writing {
  href: string
  label: string
}

interface WorkEntry {
  id: string
  years: string
  name: string
  focus: string
  href: string
}

interface Role extends WorkEntry {
  title: string
  place: string
  dates: string
  site?: string
  summary: string
  points: string[]
  writing?: Writing
}

const roles: (Role | WorkEntry)[] = [
  {
    id: 'legora',
    years: '’25–',
    name: 'Legora',
    focus: 'Design systems',
    href: 'https://www.legora.com',
  },
  {
    id: 'typeform',
    years: '’22–25',
    name: 'Typeform',
    focus: 'Design systems',
    title: 'Senior Frontend Engineer',
    place: 'Barcelona',
    dates: 'February 2022 — September 2025',
    href: 'https://www.typeform.com',
    site: 'typeform.com',
    summary:
      'On the design system team I looked after the component library, tokens, the asset vault, and the documentation site, and wrote the way other teams contribute back. Before that I was on experiments, building onboarding that helped people get more out of their forms. I wrote about keeping the docs current with Notion, Storybook, and automation.',
    points: [
      'React components, tokens, and assets in a Turborepo.',
      'Documentation in Docusaurus, behavior in Storybook.',
      'A contribution model for the rest of the company.',
      'Earlier, onboarding experiments in React, with a Node and TypeScript backend.',
    ],
    writing: {
      href: 'https://medium.com/typeforms-engineering-blog/design-system-documentation-at-scale-leveraging-ai-and-automation-b09c9e1a8921',
      label: 'Design system documentation at scale',
    },
  },
  {
    id: 'klarna',
    years: '’20–22',
    name: 'Klarna',
    focus: 'Klarna app',
    title: 'Software Engineer, JavaScript',
    place: 'Stockholm',
    dates: 'March 2020 — February 2022',
    href: 'https://www.klarna.com',
    site: 'klarna.com',
    summary:
      'I worked on the Hosted Payment Page, the integration merchants use in store and online, and on a React Native flow for paying in store with a QR code. A Node BFF sat between the app and the backends.',
    points: [
      'Hosted Payment Page in React for in-store and e-commerce.',
      'In-store QR payments in the Klarna app.',
      'A Node lambda between the app and several backends.',
    ],
  },
  {
    id: 'vtex',
    years: '’17–20',
    name: 'VTEX',
    focus: 'Checkout',
    title: 'Frontend Engineer',
    place: 'Rio de Janeiro',
    dates: 'June 2017 — January 2020',
    href: 'https://www.vtex.com',
    site: 'vtex.com',
    summary:
      'I was responsible for checkout, served to about 2,000 stores. It completed roughly 150,000 orders a day, and 650,000 on a Black Friday record. React and Redux ran alongside the older Knockout screens.',
    points: [
      'Checkout UI for about 2,000 stores.',
      'About 150,000 orders a day, 650,000 on a record Black Friday.',
      'React and Redux living next to a Knockout codebase.',
    ],
  },
  {
    id: 'huge',
    years: '’15–17',
    name: 'Huge',
    focus: 'Web',
    title: 'Web Engineer',
    place: 'Rio de Janeiro',
    dates: 'November 2015 — May 2017',
    href: 'https://www.hugeinc.com',
    site: 'hugeinc.com',
    summary:
      'I built web applications for large companies, mostly on the frontend. The longest was a year-long internet banking app for BV Financeira, covering credit card statements and loans, including IE 10.',
    points: [
      'Client products in AngularJS, Sass, and HTML.',
      'Internet banking for BV Financeira.',
      'Credit card statements and loans, through IE 10.',
    ],
  },
  {
    id: 'dclick',
    years: '’15',
    name: 'DClick',
    focus: 'Web',
    title: 'Frontend Developer',
    place: 'Brazil',
    dates: 'February 2015 — September 2015',
    href: 'http://dclick.com.br',
    site: 'dclick.com.br',
    summary:
      'I maintained client web apps and shipped new features in short iterations. AngularJS, HTML, and CSS on the front, with Java and Spring behind them.',
    points: [
      'Client web applications, shipped in short cycles.',
      'AngularJS and Bootstrap on the frontend.',
      'Java and Spring on the backend.',
    ],
  },
]

const Slash: React.FC = () => (
  <svg
    className="slash"
    width="16"
    height="16"
    viewBox="0 0 20 20"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M12.5 5.67 7.5 14.33"
      stroke="var(--separator)"
      strokeWidth="var(--hairline)"
      vectorEffect="non-scaling-stroke"
      strokeLinecap="round"
    />
  </svg>
)

const ExperienceList: React.FC = () => {
  const [active, setActive] = useState<Role | null>(null)

  return (
    <section className="work" aria-labelledby="work-label">
      <h2 id="work-label" className="sr-only">
        Work
      </h2>
      <div className="work-head" aria-hidden="true" data-enter>
        <span className="col-year">Year</span>
        <span />
        <span>Work</span>
        <span className="col-focus">Focus</span>
      </div>
      <ul className="work-list" data-enter>
        {roles.map((role) => {
          const label = (
            <>
              <span className="col-year">{role.years}</span>
              <Slash />
              <span className="col-name">{role.name}</span>
              <span className="col-focus">{role.focus}</span>
            </>
          )
          return (
            <li key={role.id}>
              {'summary' in role ? (
                <button
                  type="button"
                  className="work-row"
                  aria-expanded={role === active}
                  onClick={() => setActive(role === active ? null : role)}
                  onPointerEnter={playHoverSound}
                >
                  {label}
                </button>
              ) : (
                <a
                  className="work-row"
                  href={role.href}
                  target="_blank"
                  rel="noreferrer"
                  onPointerEnter={playHoverSound}
                >
                  {label}
                </a>
              )}
            </li>
          )
        })}
      </ul>

      {active && (
        <article
          key={active.id}
          ref={staggerEntrance}
          className="detail"
          aria-live="polite"
          aria-atomic="true"
        >
          <hr className="separator detail-rule" data-enter aria-hidden="true" />
          <header className="detail-header">
            <h3 data-enter>{active.name}</h3>
            <p className="detail-title" data-enter>
              {active.title}
            </p>
            <p className="detail-meta" data-enter>
              {active.place}
              {' · '}
              {active.dates}
            </p>
          </header>
          <p className="detail-summary" data-enter>
            {active.summary}
          </p>
          <ul className="detail-points" data-enter>
            {active.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          <p className="detail-links" data-enter>
            {active.href && active.site && (
              <MarkerLink href={active.href} target="_blank" rel="noreferrer">
                {active.site}
              </MarkerLink>
            )}
            {active.writing && (
              <MarkerLink
                href={active.writing.href}
                target="_blank"
                rel="noreferrer"
              >
                {active.writing.label}
              </MarkerLink>
            )}
          </p>
        </article>
      )}
    </section>
  )
}

export default ExperienceList
