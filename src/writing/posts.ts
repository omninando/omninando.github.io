export type WritingPost = {
  slug: string
  title: string
  date: string
  dateLabel: string
  publication: string
  excerpt: string
  dek?: string
  originalUrl: string
  lang: 'en' | 'pt'
}

export const posts: WritingPost[] = [
  {
    slug: 'design-system-documentation-at-scale',
    title: 'Design System Documentation at Scale: Leveraging AI and Automation',
    date: '2025-10-03',
    dateLabel: 'October 3, 2025',
    publication: 'Typeform’s Engineering Blog',
    excerpt:
      'In today’s fast-paced development environment, maintaining up-to-date design system documentation while minimizing maintenance overhead presents a significant challenge.',
    originalUrl:
      'https://medium.com/typeforms-engineering-blog/design-system-documentation-at-scale-leveraging-ai-and-automation-b09c9e1a8921',
    lang: 'en',
  },
  {
    slug: 'alem-das-cores',
    title: 'Além das Cores',
    date: '2015-06-27',
    dateLabel: 'June 27, 2015',
    publication: 'Além das Cores',
    dek: 'Uma perspectiva um tanto diferente do mundo',
    excerpt: 'Uma perspectiva um tanto diferente do mundo',
    originalUrl:
      'https://medium.com/alem-das-cores/al%C3%A9m-das-cores-40b371520df7',
    lang: 'pt',
  },
]

export function getPost(slug: string) {
  return posts.find((post) => post.slug === slug)
}
