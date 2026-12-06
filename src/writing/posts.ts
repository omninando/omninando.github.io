export type WritingPost = {
  slug: string
  title: string
  date: string
  dateLabel: string
  publication?: string
  dek?: string
  originalUrl?: string
  lang: 'en' | 'pt'
}

export const posts: WritingPost[] = [
  {
    slug: 'youre-probably-doing-shortcuts-wrong',
    title: 'You\'re probably doing shortcuts wrong',
    date: '2026-12-06',
    dateLabel: 'December 2026',
    lang: 'en',
  },
  {
    slug: 'design-system-documentation-at-scale',
    title: 'Design System Documentation at Scale: Leveraging AI and Automation',
    date: '2025-10-03',
    dateLabel: 'October 2025',
    publication: 'Typeform’s Engineering Blog',
    originalUrl:
      'https://medium.com/typeforms-engineering-blog/design-system-documentation-at-scale-leveraging-ai-and-automation-b09c9e1a8921',
    lang: 'en',
  },
  {
    slug: 'alem-das-cores',
    title: 'Beyond the Colors',
    date: '2015-06-27',
    dateLabel: 'June 2015',
    publication: 'Beyond the Colors',
    dek: 'A somewhat different perspective on the world',
    originalUrl:
      'https://medium.com/alem-das-cores/al%C3%A9m-das-cores-40b371520df7',
    lang: 'en',
  },
]

// Listings show only the main title; the subtitle after the colon stays on
// the article page.
export function listTitle(post: WritingPost) {
  return post.title.split(':')[0]
}

export function getPost(slug: string) {
  return posts.find((post) => post.slug === slug)
}
