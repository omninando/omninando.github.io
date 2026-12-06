import { useEffect } from 'react'
import HomeLink from './home-link'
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
    <article
      className={
        post.originalUrl ? 'writing-post' : 'writing-post writing-post-original'
      }
      lang={post.lang}
    >
      <div className="intro-heading">
        <p className="writing-back">
          <HomeLink />
        </p>
        <ThemeToggle />
      </div>
      <h1>{post.title}</h1>
      {post.dek ? <p className="writing-dek">{post.dek}</p> : null}
      <p className="writing-meta">
        <time dateTime={post.date}>{post.dateLabel}</time>
        {post.publication ? (
          <>
            <span aria-hidden="true"> · </span>
            {post.publication}
          </>
        ) : null}
      </p>
      {post.originalUrl ? (
        <p className="writing-origin" lang="en">
          <MarkerLink href={post.originalUrl} target="_blank" rel="noreferrer">
            Originally posted on Medium.
          </MarkerLink>
        </p>
      ) : null}
      <ArticleToc slug={post.slug} />
      <ArticleBody slug={post.slug} />
    </article>
  )
}
