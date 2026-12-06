import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createServer } from 'vite'
import { socialPages } from './og-pages.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ROOT_MARKER = '<div id="root"></div>'
const PRELOAD = /<link rel="preload" as="image" href="[^"]+"\/>/g

function hoistImagePreloads(shell, body) {
  const links = body.match(PRELOAD) ?? []
  const cleaned = body.replace(PRELOAD, '')
  if (links.length === 0) return { shell, body: cleaned }
  const block = links.map((link) => `    ${link}`).join('\n')
  return {
    shell: shell.replace('</head>', `${block}\n  </head>`),
    body: cleaned,
  }
}

function essayTitle(entry) {
  return entry.title.replace(/ — Fernando Coelho$/, '')
}

// React escapes apostrophes in server HTML. Compare the text a reader sees.
function textOf(html) {
  return html
    .replace(/&#x27;/gi, "'")
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&')
}

function targets() {
  const pages = socialPages()
  return [
    {
      file: 'dist/index.html',
      pathname: pages.home.pathname,
      needle: 'design systems engineer in Stockholm',
    },
    {
      file: 'dist/resume/index.html',
      pathname: pages.resume.pathname,
      needle: 'Fernando de Almeida Coelho',
    },
    {
      file: 'dist/writing/index.html',
      pathname: pages.writing.pathname,
      needle: essayTitle(pages.essays[0]),
    },
    ...pages.essays.map((entry) => ({
      file: path.join('dist', entry.route, 'index.html'),
      pathname: entry.pathname,
      needle: essayTitle(entry),
    })),
    {
      file: 'dist/experiments/index.html',
      pathname: pages.experimentsIndex.pathname,
      needle: 'Experiments',
    },
    ...pages.experiments.map((entry) => ({
      file: path.join('dist', entry.route, 'index.html'),
      pathname: entry.pathname,
      needle: essayTitle(entry),
    })),
  ]
}

function assertShell(file, html) {
  const notFound = fs.readFileSync(path.join(root, 'dist/404.html'), 'utf8')
  if (!notFound.includes('<title>Not found — Fernando Coelho</title>')) {
    throw new Error('404 is missing its own title.')
  }
  if (!notFound.includes('This address does not match a page')) {
    throw new Error('404 is missing its own description.')
  }
  if (notFound.includes('rel="canonical"') || notFound.includes('property="og:url"')) {
    throw new Error('404 should not canonicalize to another page.')
  }
  if (notFound.includes('application/ld+json')) {
    throw new Error('404 should not carry the homepage Person markup.')
  }
  if (!notFound.includes(ROOT_MARKER)) {
    throw new Error('404 should keep an empty root for the client app.')
  }

  const home = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8')
  if (!home.includes('application/ld+json') || !home.includes('"@type": "Person"')) {
    throw new Error('Home page is missing Person JSON-LD.')
  }
  if (!html.includes('href="/writing/"')) {
    throw new Error(`${file} does not link to /writing/.`)
  }

  const robots = fs.readFileSync(path.join(root, 'dist/robots.txt'), 'utf8')
  if (!robots.includes('Allow: /') || !robots.includes('Sitemap: https://omninando.com/sitemap.xml')) {
    throw new Error('robots.txt is missing the allow rule or sitemap.')
  }
  const sitemap = fs.readFileSync(path.join(root, 'dist/sitemap.xml'), 'utf8')
  for (const loc of [
    'https://omninando.com/',
    'https://omninando.com/writing/',
    'https://omninando.com/writing/design-system-documentation-at-scale/',
    'https://omninando.com/writing/alem-das-cores/',
    'https://omninando.com/experiments/',
    'https://omninando.com/experiments/product-image-generator/',
    'https://omninando.com/resume/',
  ]) {
    if (!sitemap.includes(`<loc>${loc}</loc>`)) {
      throw new Error(`Sitemap is missing ${loc}.`)
    }
  }
  if (sitemap.includes('https://omninando.com/writing<')) {
    throw new Error('Sitemap writing URL is missing its trailing slash.')
  }
}

export async function prerenderBodies() {
  const vite = await createServer({
    configFile: path.join(root, 'vite.config.ts'),
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'error',
  })

  try {
    const { render } = await vite.ssrLoadModule('/src/entry-prerender.tsx')
    const pages = targets()
    for (const page of pages) {
      const htmlPath = path.join(root, page.file)
      const shell = fs.readFileSync(htmlPath, 'utf8')
      if (!shell.includes(ROOT_MARKER)) {
        throw new Error(`${page.file} has no empty #root to fill.`)
      }
      const rendered = render(page.pathname)
      if (!textOf(rendered).includes(page.needle)) {
        throw new Error(`Prerender of ${page.pathname} did not include “${page.needle}”.`)
      }
      const { shell: withPreloads, body } = hoistImagePreloads(shell, rendered)
      if (body.includes('<link')) {
        throw new Error(`Prerender of ${page.pathname} still has a link in the body.`)
      }
      const html = withPreloads.replace(ROOT_MARKER, `<div id="root">${body}</div>`)
      if (page.pathname === '/') assertShell(page.file, body)
      if (/^\/(writing|experiments)\//.test(page.pathname)) {
        const canonical = `https://omninando.com${page.pathname}`
        if (!html.includes(`rel="canonical" href="${canonical}"`)) {
          throw new Error(`${page.file} canonical is not ${canonical}.`)
        }
        if (!html.includes(`property="og:url" content="${canonical}"`)) {
          throw new Error(`${page.file} og:url is not ${canonical}.`)
        }
      }
      if (page.pathname === '/resume/' && html.includes('a software engineer')) {
        throw new Error('Resume description still says software engineer.')
      }
      fs.writeFileSync(htmlPath, html)
      console.log(`Prerendered ${page.pathname}`)
    }
  } finally {
    await vite.close()
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  prerenderBodies().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
