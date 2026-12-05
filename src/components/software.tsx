import MarkerLink from './marker-link'
import { StackSection } from './stack-section'

const software = [
  {
    name: 'Echo Design System',
    note: 'tokens, components, and patterns for Typeform',
    href: 'https://typeform.design/echo-design-system/',
  },
]

const SoftwareList = () => {
  return (
    <StackSection id="software-label" title="Software">
      <ul className="stack-list">
        {software.map((item) => (
          <li key={item.name}>
            <div className="stack-line">
              <MarkerLink href={item.href} target="_blank" rel="noreferrer">
                <span className="stack-name">{item.name}</span>
                <span className="stack-note">, {item.note}</span>
              </MarkerLink>
            </div>
          </li>
        ))}
      </ul>
    </StackSection>
  )
}

export default SoftwareList
