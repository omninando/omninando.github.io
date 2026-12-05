import MarkerLink from './marker-link'
import { StackSection } from './stack-section'
import { posts } from '../writing/posts'

function WritingItems() {
  return (
    <ul className="writing-list stack-list" aria-label="Writing">
      {posts.map((post) => (
        <li key={post.slug}>
          <div className="stack-line">
            <MarkerLink href={`/writing/${post.slug}`}>
              <span className="stack-name">{post.title}</span>
            </MarkerLink>
            <time className="stack-meta" dateTime={post.date}>
              {post.dateLabel}
            </time>
          </div>
          <p className="writing-excerpt">{post.excerpt}</p>
        </li>
      ))}
    </ul>
  )
}

const WritingList = () => {
  return (
    <StackSection id="writing-label" title="Writing">
      <WritingItems />
    </StackSection>
  )
}

export function WritingIndex() {
  return (
    <>
      <p className="writing-back" data-enter>
        <MarkerLink href="/">Home</MarkerLink>
      </p>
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
