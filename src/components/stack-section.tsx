import type { ReactNode } from 'react'

type StackSectionProps = {
  id: string
  title: string
  children: ReactNode
}

export function StackSection({ id, title, children }: StackSectionProps) {
  return (
    <section className="stack-section" aria-labelledby={id} data-enter>
      <h2 id={id} className="stack-label">
        {title}
      </h2>
      <div className="stack-body">{children}</div>
    </section>
  )
}
