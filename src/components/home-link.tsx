import MarkerLink from './marker-link'

type HomeLinkProps = {
  className?: string
}

const HomeLink = ({ className }: HomeLinkProps) => (
  <MarkerLink
    className={['home-link', className].filter(Boolean).join(' ')}
    href="/"
  >
    <svg
      className="home-link-chevron"
      viewBox="0 0 8 12"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6 1.5 1.5 6 6 10.5" />
    </svg>
    Home
  </MarkerLink>
)

export default HomeLink
