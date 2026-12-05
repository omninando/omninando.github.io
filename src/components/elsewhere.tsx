import MarkerLink from './marker-link'
import { StackSection } from './stack-section'

const links = [
  {
    name: 'Email',
    note: 'nandoacoelho@gmail.com',
    href: 'mailto:nandoacoelho@gmail.com',
  },
  {
    name: 'LinkedIn',
    note: 'nandocoelho',
    href: 'https://www.linkedin.com/in/nandocoelho',
  },
  {
    name: 'X',
    note: '@omninando',
    href: 'https://x.com/omninando',
  },
  {
    name: 'GitHub',
    note: 'omninando',
    href: 'https://github.com/omninando',
  },
  {
    name: 'Résumé',
    note: 'site',
    href: '/resume',
  },
]

const Elsewhere = () => {
  return (
    <StackSection id="elsewhere-label" title="Where to find me">
      <ul className="stack-list">
        {links.map((link) => {
          const external = link.href.startsWith('http')
          return (
            <li key={link.name}>
              <div className="stack-line">
                <MarkerLink
                  href={link.href}
                  {...(external
                    ? { target: '_blank', rel: 'noreferrer' }
                    : {})}
                >
                  <span className="stack-name">{link.name}</span>
                  <span className="stack-note">, {link.note}</span>
                </MarkerLink>
              </div>
            </li>
          )
        })}
      </ul>
    </StackSection>
  )
}

export default Elsewhere
