import type { ReactNode } from 'react'
import { resume, type ResumeLink } from '../content/resume'
import MarkerLink from './marker-link'
import { StackSection } from './stack-section'
import ThemeToggle from './theme-toggle'

function isExternal(href: string) {
  return /^https?:/i.test(href)
}

function ResumeHref({
  href,
  children,
  print,
  lang,
}: {
  href: string
  children: ReactNode
  print?: string
  lang?: string
}) {
  const external = isExternal(href)
  return (
    <MarkerLink
      href={href}
      lang={lang}
      data-print={print}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </MarkerLink>
  )
}

function ContactItem({ item, index }: { item: ResumeLink; index: number }) {
  return (
    <span className="resume-contact-item">
      {index > 0 && (
        <span className="resume-sep" aria-hidden="true">
          ·
        </span>
      )}
      <ResumeHref href={item.href} print={item.print}>
        {item.label}
      </ResumeHref>
    </span>
  )
}

function Resume() {
  return (
    <main className="resume">
      <header className="resume-masthead">
        <div className="resume-heading">
          <h1 className="resume-name">{resume.name}</h1>
          <ThemeToggle />
        </div>
        <p className="resume-location">{resume.location}</p>
        <div className="resume-contact">
          {resume.contacts.map((item, index) => (
            <ContactItem key={item.href} item={item} index={index} />
          ))}
        </div>
        <div className="resume-toolbar no-print">
          <a
            className="resume-action"
            href="/fernando-coelho-resume.pdf"
            download="Fernando-Coelho-Resume.pdf"
          >
            Download PDF
          </a>
          <button
            className="resume-action"
            type="button"
            onClick={() => window.print()}
          >
            Print
          </button>
          <MarkerLink className="resume-action" href="/">
            Home
          </MarkerLink>
        </div>
      </header>

      <div className="stack resume-stack">
        <StackSection id="resume-about" title="About">
          <p className="resume-prose">{resume.about}</p>
        </StackSection>

        <StackSection id="resume-skills" title="Skills">
          <ul className="stack-list resume-list">
            {resume.skills.map((skill) => (
              <li key={skill}>
                <div className="stack-line">
                  <span className="stack-note">{skill}</span>
                </div>
              </li>
            ))}
          </ul>
        </StackSection>

        <StackSection id="resume-experience" title="Experience">
          <div className="resume-entries">
            {resume.experience.map((job) => (
              <article
                key={`${job.company}-${job.dates}`}
                className="resume-entry"
              >
                <div className="stack-line resume-entry-head">
                  <div className="resume-entry-title">
                    <span className="stack-name">{job.role}</span>
                    <span className="stack-note">
                      ,{' '}
                      <ResumeHref href={job.href}>{job.company}</ResumeHref>
                    </span>
                  </div>
                  <span className="stack-meta">{job.dates}</span>
                </div>
                <p className="resume-summary">{job.summary}</p>
              </article>
            ))}
          </div>
        </StackSection>

        <StackSection id="resume-education" title="Education">
          <ul className="stack-list">
            {resume.education.map((study) => (
              <li key={`${study.school}-${study.dates}`}>
                <div className="stack-line">
                  <div className="resume-entry-title">
                    <span className="stack-name">{study.program}</span>
                    <span className="stack-note">
                      ,{' '}
                      <ResumeHref href={study.href} lang={study.lang}>
                        {study.school}
                      </ResumeHref>
                    </span>
                  </div>
                  <span className="stack-meta">{study.dates}</span>
                </div>
              </li>
            ))}
          </ul>
        </StackSection>

        <StackSection id="resume-courses" title="Courses">
          <ul className="stack-list">
            {resume.courses.map((course) => (
              <li key={course.href}>
                <div className="stack-line">
                  <ResumeHref href={course.href}>
                    <span className="stack-name">{course.label}</span>
                  </ResumeHref>
                </div>
              </li>
            ))}
          </ul>
        </StackSection>

        <StackSection id="resume-languages" title="Languages">
          <ul className="stack-list">
            {resume.languages.map((language) => (
              <li key={language}>
                <div className="stack-line">
                  <span className="stack-note">{language}</span>
                </div>
              </li>
            ))}
          </ul>
        </StackSection>
      </div>
    </main>
  )
}

export default Resume
