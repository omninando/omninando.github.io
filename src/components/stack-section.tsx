import type { ReactNode } from 'react'
import MarkerLink from './marker-link'

type StackSectionProps = {
  id: string
  title: string
  href?: string
  children: ReactNode
}

export function StackSection({ id, title, href, children }: StackSectionProps) {
  return (
    <section className="stack-section" aria-labelledby={id} data-enter>
      <h2 id={id} className="stack-label">
        {href ? <MarkerLink href={href}>{title}</MarkerLink> : title}
      </h2>
      <div className="stack-body">{children}</div>
    </section>
  )
}
