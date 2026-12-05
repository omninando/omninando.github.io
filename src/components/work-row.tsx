import MarkerLink from './marker-link'

type WorkRowProps = {
  company: string
  role: string
  dates: string
  href: string
}

export function WorkRow({ company, role, dates, href }: WorkRowProps) {
  return (
    <div className="work-row">
      <div className="stack-line work-row-line">
        <span className="work-row-copy">
          <MarkerLink href={href} target="_blank" rel="noreferrer">
            <span className="stack-name">{company}</span>
          </MarkerLink>
          <span className="stack-comma">, </span>
          <span className="stack-note">{role}</span>
        </span>
        <span className="stack-meta">{dates}</span>
      </div>
    </div>
  )
}
