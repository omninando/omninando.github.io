import type { ReactNode } from 'react'
import { resume, type ResumeLink } from '../content/resume'

function isExternal(href: string) {
  return /^https?:/i.test(href)
}

function ResumeLink({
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
    <a
      className="resume-link"
      href={href}
      lang={lang}
      data-print={print}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </a>
  )
}

function ContactItem({ item, index }: { item: ResumeLink; index: number }) {
  return (
    <span className="resume-contact-item">
      {index > 0 && (
        <span className="resume-sep" aria-hidden="true">
          |
        </span>
      )}
      <ResumeLink href={item.href} print={item.print}>
        {item.label}
      </ResumeLink>
    </span>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

  return (
    <section className="resume-section" aria-labelledby={id}>
      <h2 id={id} className="resume-section-title">
        {title}
      </h2>
      {children}
    </section>
  )
}

function Resume() {
  return (
    <main className="resume-main flex w-full justify-center px-4 md:px-0">
      <div className="resume-sheet w-full md:max-w-[90%]">
        <header className="resume-masthead">
          <p className="resume-kicker no-print">Resume</p>
          <h1 className="resume-name">{resume.name}</h1>
          <p className="resume-location">{resume.location}</p>
          <div className="resume-contact">
            {resume.contacts.map((item, index) => (
              <ContactItem key={item.href} item={item} index={index} />
            ))}
          </div>
          <div className="resume-toolbar no-print">
            <a
              className="button border rounded-xl px-4 py-2"
              href="/fernando-coelho-resume.pdf"
              download="Fernando-Coelho-Resume.pdf"
            >
              Download PDF
            </a>
            <button
              className="button border rounded-xl px-4 py-2"
              type="button"
              onClick={() => window.print()}
            >
              Print
            </button>
          </div>
        </header>

        <Section title="About me">
          <p className="resume-prose">{resume.about}</p>
        </Section>

        <Section title="Skills">
          <ul className="resume-list">
            {resume.skills.map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
        </Section>

        <Section title="Experience">
          <div className="resume-entries">
            {resume.experience.map((job) => (
              <article
                key={`${job.company}-${job.dates}`}
                className="resume-entry"
              >
                <div className="resume-entry-head">
                  <h3 className="resume-role">{job.role}</h3>
                  <p className="resume-meta">
                    <ResumeLink href={job.href}>{job.company}</ResumeLink>
                    <span className="resume-sep" aria-hidden="true">
                      |
                    </span>
                    <span>{job.dates}</span>
                  </p>
                </div>
                <p className="resume-summary">{job.summary}</p>
              </article>
            ))}
          </div>
        </Section>

        <Section title="Education">
          <div className="resume-entries">
            {resume.education.map((study) => (
              <article
                key={`${study.school}-${study.dates}`}
                className="resume-entry is-compact"
              >
                <div className="resume-entry-head">
                  <h3 className="resume-role">{study.program}</h3>
                  <p className="resume-meta">
                    <ResumeLink href={study.href} lang={study.lang}>
                      {study.school}
                    </ResumeLink>
                    <span className="resume-sep" aria-hidden="true">
                      |
                    </span>
                    <span>{study.dates}</span>
                  </p>
                </div>
              </article>
            ))}
          </div>
        </Section>

        <Section title="Relevant Courses">
          <ul className="resume-list">
            {resume.courses.map((course) => (
              <li key={course.href}>
                <ResumeLink href={course.href}>{course.label}</ResumeLink>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Languages">
          <ul className="resume-list">
            {resume.languages.map((language) => (
              <li key={language}>{language}</li>
            ))}
          </ul>
        </Section>
      </div>
    </main>
  )
}

export default Resume
