import { useEffect } from 'react'
import MarkerLink from './marker-link'
import { ArticleBody } from '../writing/articles'
import type { WritingPost } from '../writing/posts'

export function WritingPostPage({ post }: { post: WritingPost }) {
  useEffect(() => {
    const previous = document.title
    document.title = `${post.title} — Fernando Coelho`
    return () => {
      document.title = previous
    }
  }, [post.title])

  return (
    <article className="writing-post" lang={post.lang}>
      <p className="writing-back" data-enter>
        <MarkerLink href="/">Home</MarkerLink>
      </p>
      <h1 data-enter>{post.title}</h1>
      {post.dek ? (
        <p className="writing-dek" data-enter>
          {post.dek}
        </p>
      ) : null}
      <p className="writing-meta" data-enter>
        <time dateTime={post.date}>{post.dateLabel}</time>
        <span aria-hidden="true"> · </span>
        {post.publication}
      </p>
      <p className="writing-origin" lang="en" data-enter>
        <MarkerLink href={post.originalUrl} target="_blank" rel="noreferrer">
          Originally posted on Medium.
        </MarkerLink>
      </p>
      <ArticleBody slug={post.slug} />
    </article>
  )
}

export function WritingMissing() {
  return (
    <>
      <p className="writing-back">
        <MarkerLink href="/">Home</MarkerLink>
      </p>
      <h1 className="writing-page-title">Not found</h1>
      <p className="writing-excerpt">
        <MarkerLink href="/writing">Writing</MarkerLink>
      </p>
    </>
  )
}
