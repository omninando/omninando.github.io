import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export const SITE = 'https://omninando.com'
export const OG_WIDTH = 1200
export const OG_HEIGHT = 630
const HOME_DESCRIPTION =
  "Olá, I'm Fernando Coelho, a Brazilian design systems engineer in Stockholm, building the product UI for legal work at Legora."

const BLURBS = {
  'youre-probably-doing-shortcuts-wrong':
    'The hint says slash. On a Swedish keyboard that shortcut zooms the page out.',
  'design-system-documentation-at-scale':
    'How Typeform keeps design system documentation current with AI, Notion, and automated workflows.',
  'alem-das-cores':
    'What deuteranomaly changes in daily life and in design, and why accessible color is part of the work rather than a checklist.',
}

function loadPosts() {
  const source = fs.readFileSync(
    path.join(root, 'src/writing/posts.ts'),
    'utf8'
  )
  const array = source.slice(source.indexOf('export const posts'))
  const blocks = array.match(/\{[^{}]*\}/g) ?? []
  return blocks
    .map((block) => ({
      slug: field(block, 'slug'),
      title: field(block, 'title'),
      date: field(block, 'date'),
      dateLabel: field(block, 'dateLabel'),
      publication: field(block, 'publication'),
      dek: field(block, 'dek'),
    }))
    .filter((post) => post.slug && post.title)
}

function field(block, name) {
  const match = block.match(new RegExp(`${name}:\\s*'((?:\\\\'|[^'])*)'`))
  return match ? match[1].replace(/\\'/g, "'") : undefined
}

// The title before any colon, over its subtitle, the dek, or the date.
function essayCard(post) {
  const i = post.title.indexOf(':')
  return i === -1
    ? { title: post.title, sub: post.dek || post.dateLabel }
    : { title: post.title.slice(0, i), sub: post.title.slice(i + 1).trim() }
}

function page({
  id,
  route,
  pathname,
  title,
  description,
  imageAlt,
  type = 'website',
  published,
  card,
}) {
  return {
    id,
    route,
    pathname,
    title,
    description,
    image: `/og/${id}.png`,
    imageAlt,
    type,
    published,
    card,
  }
}

export function socialPages() {
  const posts = loadPosts()

  const home = page({
    id: 'home',
    pathname: '/',
    title: 'Fernando Coelho — Design Systems Engineer',
    description: HOME_DESCRIPTION,
    imageAlt: 'Fernando Coelho, design systems engineer in Stockholm',
    card: {
      layout: 'sentence',
      lines: [
        'Fernando Coelho',
        'is a Brazilian',
        'design systems',
        'engineer in Stockholm',
        'building product UI',
        'for legal work at Legora',
      ],
    },
  })

  const writing = page({
    id: 'writing',
    route: 'writing',
    pathname: '/writing/',
    title: 'Writing — Fernando Coelho',
    description:
      'Essays on design-system documentation at scale, and on designing while colorblind.',
    imageAlt: 'Writing by Fernando Coelho',
    card: { title: 'Writing', sub: 'Fernando Coelho' },
  })

  const essays = posts.map((post) =>
    page({
      id: post.slug,
      route: `writing/${post.slug}`,
      pathname: `/writing/${post.slug}/`,
      title: `${post.title} — Fernando Coelho`,
      description: BLURBS[post.slug] || post.dek || post.publication,
      imageAlt: post.title,
      type: 'article',
      published: post.date,
      card: essayCard(post),
    })
  )

  const resume = page({
    id: 'resume',
    pathname: '/resume/',
    title: 'Fernando Coelho — Resume',
    description:
      'Resume of Fernando Coelho, a design systems engineer based in Stockholm.',
    imageAlt: 'Resume of Fernando de Almeida Coelho',
    card: { title: 'Fernando de Almeida Coelho', sub: 'Resume' },
  })

  return {
    home,
    writing,
    essays,
    resume,
    all: [home, writing, ...essays, resume],
  }
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
}

export function notFoundPage() {
  return {
    id: 'not-found',
    pathname: null,
    title: 'Not found — Fernando Coelho',
    description:
      'This address does not match a page on Fernando Coelho’s site.',
    image: '/og/home.png',
    imageAlt: 'Fernando Coelho, design systems engineer in Stockholm',
    type: 'website',
  }
}

export function socialBlock(entry) {
  const url = entry.pathname ? `${SITE}${entry.pathname}` : ''
  const image = `${SITE}${entry.image}`
  const title = escapeAttr(entry.title)
  const description = escapeAttr(entry.description)
  const alt = escapeAttr(entry.imageAlt)
  const published = entry.published
    ? `\n    <meta property="article:published_time" content="${escapeAttr(entry.published)}" />`
    : ''
  const canonical = url ? `\n    <link rel="canonical" href="${url}" />` : ''
  const ogUrl = url ? `\n    <meta property="og:url" content="${url}" />` : ''
  const twitterUrl = url
    ? `\n    <meta name="twitter:url" content="${url}" />`
    : ''

  return `    <meta name="description" content="${description}" />${canonical}
    <meta property="og:type" content="${entry.type}" />
    <meta property="og:site_name" content="Fernando Coelho" />
    <meta property="og:locale" content="en_US" />${ogUrl}
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="${OG_WIDTH}" />
    <meta property="og:image:height" content="${OG_HEIGHT}" />
    <meta property="og:image:alt" content="${alt}" />${published}
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="@omninando" />
    <meta name="twitter:creator" content="@omninando" />${twitterUrl}
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${image}" />
    <meta name="twitter:image:alt" content="${alt}" />`
}

export function sitemapXml(pages = socialPages()) {
  const entries = [pages.home, pages.writing, ...pages.essays, pages.resume]
  const urls = entries
    .map((entry) => {
      const loc = escapeXml(`${SITE}${entry.pathname}`)
      const lastmod = entry.published
        ? `\n    <lastmod>${escapeXml(entry.published)}</lastmod>`
        : ''
      return `  <url>\n    <loc>${loc}</loc>${lastmod}\n  </url>`
    })
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

export function robotsTxt() {
  return `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

const SOCIAL_TAG =
  /[ \t]*<(?:meta|link)\b[^>]*(?:name="(?:description|twitter:[^"]+)"|property="(?:og:[^"]+|article:[^"]+)"|itemprop="(?:name|description)"|rel="(?:canonical|author|publisher)")[^>]*>\s*/gi

export function applySocial(html, entry) {
  const stripped = html.replace(SOCIAL_TAG, '')
  const titled = stripped.replace(
    /<title>[^<]*<\/title>/,
    `<title>${escapeAttr(entry.title)}</title>`
  )
  return titled.replace(/[ \t]*<\/head>/, `${socialBlock(entry)}\n  </head>`)
}

export function pageForPath(pathname, pages = socialPages()) {
  const path =
    decodeURIComponent(String(pathname || '/').split('?')[0])
      .replace(/\/index\.html$/, '')
      .replace(/\/+$/, '') || '/'

  if (path === '/' || path === '/index.html') return pages.home
  if (path === '/resume') return pages.resume
  if (path === '/writing') return pages.writing
  if (path.startsWith('/writing/')) {
    const slug = path.slice('/writing/'.length)
    return pages.essays.find((entry) => entry.id === slug) ?? null
  }
  return null
}
