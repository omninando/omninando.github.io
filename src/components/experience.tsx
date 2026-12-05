import React, { useCallback, useState } from 'react'
import { companyLogos } from '../helpers/company-logos'
import { useFollowLens } from '../helpers/use-follow-lens'
import { WorkRow } from './work-row'

interface Role {
  id: string
  years: string
  name: string
  focus: string
}

const roles: Role[] = [
  { id: 'legora', years: '’25–', name: 'Legora', focus: 'Design systems' },
  { id: 'typeform', years: '’22–25', name: 'Typeform', focus: 'Design systems' },
  { id: 'klarna', years: '’20–22', name: 'Klarna', focus: 'Klarna app' },
  { id: 'vtex', years: '’17–20', name: 'VTEX', focus: 'Checkout' },
  { id: 'huge', years: '’15–17', name: 'Huge', focus: 'Web' },
  { id: 'dclick', years: '’15', name: 'DClick', focus: 'Web' },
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
      <ul
        className="work-list"
        data-enter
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
              years={role.years}
              name={role.name}
              focus={role.focus}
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
    </section>
  )
}

export default ExperienceList
