import React from 'react'
import { StackSection } from './stack-section'
import { WorkRow } from './work-row'

interface Role {
  id: string
  company: string
  role: string
  dates: string
  href: string
}

const roles: Role[] = [
  {
    id: 'legora',
    company: 'Legora',
    role: 'Senior Design Systems Engineer',
    dates: '2025 – Present',
    href: 'https://www.legora.com',
  },
  {
    id: 'typeform',
    company: 'Typeform',
    role: 'Senior Software Engineer',
    dates: '2022 – 2025',
    href: 'https://www.typeform.com',
  },
  {
    id: 'klarna',
    company: 'Klarna',
    role: 'Software Engineer',
    dates: '2020 – 2022',
    href: 'https://www.klarna.com',
  },
  {
    id: 'vtex',
    company: 'VTEX',
    role: 'Front End Engineer',
    dates: '2017 – 2020',
    href: 'https://www.vtex.com',
  },
  {
    id: 'huge',
    company: 'Huge',
    role: 'Web Engineer',
    dates: '2015 – 2017',
    href: 'https://www.hugeinc.com',
  },
  {
    id: 'dclick',
    company: 'DClick',
    role: 'Front End Developer',
    dates: '2015',
    href: 'http://dclick.com.br',
  },
]

const ExperienceList: React.FC = () => {
  return (
    <StackSection id="work-label" title="Work">
      <ul className="work-list">
        {roles.map((role) => (
          <li key={role.id}>
            <WorkRow
              company={role.company}
              role={role.role}
              dates={role.dates}
              href={role.href}
            />
          </li>
        ))}
      </ul>
    </StackSection>
  )
}

export default ExperienceList
