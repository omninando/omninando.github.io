import React, { useState } from 'react'
import { companyLogos } from '../helpers/company-logos'
import { staggerEntrance } from '../helpers/stagger-entrance'
import { WorkRowButton } from './work-row'

interface Writing {
  href: string
  label: string
}

interface Role {
  id: string
  years: string
  name: string
  focus: string
  href: string
  title: string
  place: string
  dates: string
  site?: string
  summary: string
  points: string[]
  writing?: Writing
}

const roles: Role[] = [
  {
    id: 'legora',
    years: '’25–',
    name: 'Legora',
    focus: 'Design systems',
    title: 'Design Systems Engineer',
    place: 'Stockholm',
    dates: 'September 2025 — Present',
    href: 'https://www.legora.com',
    site: 'legora.com',
    summary:
      'I build the product UI and design system for Legora, an agentic operating system for legal work. The focus is accessibility, consistency of design intent, and the components teams ship with every day.',
    points: [
      'Product UI and design-system components.',
      'Tokens, patterns, and contribution paths for the rest of the company.',
      'Accessibility and consistency across the agentic legal workspace.',
    ],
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

const ExperienceList: React.FC = () => {
  const [active, setActive] = useState<Role | null>(null)

  return (
    <section
      className={['work', active ? 'work-has-active' : '']
        .filter(Boolean)
        .join(' ')}
      aria-labelledby="work-label"
    >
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
        {roles.map((role) => (
          <li key={role.id}>
            <WorkRowButton
              years={role.years}
              name={role.name}
              focus={role.focus}
              logoSrc={companyLogos[role.id]}
              expanded={role === active}
              onClick={() => setActive(role === active ? null : role)}
            />
          </li>
        ))}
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
              <a
                className="detail-link"
                href={active.href}
                target="_blank"
                rel="noreferrer"
              >
                {active.site}
              </a>
            )}
            {active.writing && (
              <a
                className="detail-link"
                href={active.writing.href}
                target="_blank"
                rel="noreferrer"
              >
                {active.writing.label}
              </a>
            )}
          </p>
        </article>
      )}
    </section>
  )
}

export default ExperienceList
