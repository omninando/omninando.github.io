import { useEffect } from 'react'
import MarkerLink from './marker-link'
import { ArticleToc } from './article-toc'
import ThemeToggle from './theme-toggle'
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
      <div className="intro-heading">
        <p className="writing-back">
          <MarkerLink href="/">Home</MarkerLink>
        </p>
        <ThemeToggle />
      </div>
      <h1>{post.title}</h1>
      {post.dek ? <p className="writing-dek">{post.dek}</p> : null}
      <p className="writing-meta">
        <time dateTime={post.date}>{post.dateLabel}</time>
        <span aria-hidden="true"> · </span>
        {post.publication}
      </p>
      <p className="writing-origin" lang="en">
        <MarkerLink href={post.originalUrl} target="_blank" rel="noreferrer">
          Originally posted on Medium.
        </MarkerLink>
      </p>
      <ArticleToc slug={post.slug} />
      <ArticleBody slug={post.slug} />
    </article>
  )
}
