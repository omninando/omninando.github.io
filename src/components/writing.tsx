import HomeLink from './home-link'
import MarkerLink from './marker-link'
import { StackSection } from './stack-section'
import ThemeToggle from './theme-toggle'
import { listTitle, posts } from '../writing/posts'

function WritingItems() {
  return (
    <ul className="writing-list stack-list" aria-label="Writing">
      {posts.map((post) => (
        <li key={post.slug}>
          <div className="stack-line">
            <MarkerLink href={`/writing/${post.slug}/`}>
              <span className="stack-name">{listTitle(post)}</span>
            </MarkerLink>
            <time className="stack-meta" dateTime={post.date}>
              {post.dateLabel}
            </time>
          </div>
        </li>
      ))}
    </ul>
  )
}

const WritingList = () => {
  return (
    <StackSection id="writing-label" title="Writing" href="/writing/">
      <WritingItems />
    </StackSection>
  )
}

export function WritingIndex() {
  return (
    <>
      <div className="intro-heading" data-enter>
        <p className="writing-back">
          <HomeLink />
        </p>
        <ThemeToggle />
      </div>
      <section aria-labelledby="writing-page-label">
        <h1 id="writing-page-label" className="writing-page-title" data-enter>
          Writing
        </h1>
        <WritingItems />
      </section>
    </>
  )
}

export default WritingList
