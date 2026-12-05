import React from 'react'
import { StackSection } from './stack-section'
import { WorkRow } from './work-row'

interface Role {
  id: string
  company: string
  role: string
  dates: string
}

const roles: Role[] = [
  {
    id: 'legora',
    company: 'Legora',
    role: 'Senior Design Systems Engineer',
    dates: '2025 – Present',
  },
  {
    id: 'typeform',
    company: 'Typeform',
    role: 'Senior Software Engineer',
    dates: '2022 – 2025',
  },
  {
    id: 'klarna',
    company: 'Klarna',
    role: 'Software Engineer',
    dates: '2020 – 2022',
  },
  {
    id: 'vtex',
    company: 'VTEX',
    role: 'Front End Engineer',
    dates: '2017 – 2020',
  },
  {
    id: 'huge',
    company: 'Huge',
    role: 'Web Engineer',
    dates: '2015 – 2017',
  },
  {
    id: 'dclick',
    company: 'DClick',
    role: 'Front End Developer',
    dates: '2015',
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
            />
          </li>
        ))}
      </ul>
    </StackSection>
  )
}

export default ExperienceList
