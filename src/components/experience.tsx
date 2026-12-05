import React, { useCallback, useState } from 'react'
import { companyLogos } from '../helpers/company-logos'
import { useFollowLens } from '../helpers/use-follow-lens'
import { StackSection } from './stack-section'
import { WorkRow, type WorkProduct } from './work-row'

interface Role {
  id: string
  company: string
  role: string
  dates: string
  products?: WorkProduct[]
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
    products: [
      {
        name: 'Design System',
        note: 'component library, tokens, and docs',
      },
      {
        name: 'Experiments',
        note: 'onboarding and form guidance',
      },
    ],
  },
  {
    id: 'klarna',
    company: 'Klarna',
    role: 'Software Engineer',
    dates: '2020 – 2022',
    products: [
      {
        name: 'Klarna app',
        note: 'in-store QR payments',
      },
      {
        name: 'Hosted Payment Page',
        note: 'merchant payment integration',
      },
    ],
  },
  {
    id: 'vtex',
    company: 'VTEX',
    role: 'Front End Engineer',
    dates: '2017 – 2020',
    products: [
      {
        name: 'Checkout',
        note: 'store checkout UI',
      },
    ],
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

function finePointer() {
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches
}

const ExperienceList: React.FC = () => {
  const [hoverId, setHoverId] = useState<string | null>(null)

  const previewRole = hoverId
    ? roles.find((role) => role.id === hoverId)
    : null
  const previewSrc = previewRole ? companyLogos[previewRole.id] : undefined
  const lensOpen = Boolean(previewSrc)
  const { style, moveTo } = useFollowLens(lensOpen)

  const openPreview = useCallback(
    (id: string, clientX: number, clientY: number) => {
      const entering = hoverId === null
      setHoverId(id)
      moveTo(clientX, clientY, entering)
    },
    [hoverId, moveTo]
  )

  const closePreview = useCallback(() => {
    setHoverId(null)
  }, [])

  return (
    <StackSection id="work-label" title="Work">
      <ul
        className="work-list"
        onPointerMove={(event) => {
          if (event.pointerType === 'touch' || !hoverId || !finePointer()) return
          moveTo(event.clientX, event.clientY, false)
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'touch') closePreview()
        }}
      >
        {roles.map((role) => (
          <li key={role.id}>
            <WorkRow
              company={role.company}
              role={role.role}
              dates={role.dates}
              products={role.products}
              onPointerEnter={(event) => {
                if (event.pointerType === 'touch' || !finePointer()) return
                openPreview(role.id, event.clientX, event.clientY)
              }}
              onFocus={(event) => {
                const rect = event.currentTarget.getBoundingClientRect()
                openPreview(
                  role.id,
                  rect.left + rect.width * 0.4,
                  rect.top + rect.height / 2
                )
              }}
              onBlur={() => {
                if (hoverId === role.id) closePreview()
              }}
            />
          </li>
        ))}

        {previewSrc ? (
          <div
            className={[
              'work-preview',
              style.ready ? 'work-preview-open' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-hidden="true"
            style={{
              transform: `translate3d(${style.x}px, ${style.y}px, 0) rotate(${style.rotate}deg)`,
            }}
          >
            <img
              key={previewRole?.id}
              className="work-preview-icon"
              src={previewSrc}
              alt=""
              width={64}
              height={64}
              decoding="async"
            />
          </div>
        ) : null}
      </ul>
    </StackSection>
  )
}

export default ExperienceList
