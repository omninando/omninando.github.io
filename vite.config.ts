import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
// Plain JavaScript so `node scripts/generate-og.mjs` can import it without a loader.
// @ts-expect-error no declaration file for the .mjs module.
import { applySocial, notFoundPage, pageForPath, robotsTxt, sitemapXml, socialPages } from './scripts/og-pages.mjs'

function resumeRoute(): Plugin {
  const rewrite = (req: { url?: string }, _res: unknown, next: () => void) => {
    const url = req.url ?? ''
    const path = url.split('?')[0]
    if (path === '/resume') {
      const query = url.includes('?') ? url.slice(url.indexOf('?')) : ''
      req.url = `/resume/${query}`
    }
    next()
  }

  return {
    name: 'resume-route',
    configureServer(server) {
      server.middlewares.use(rewrite)
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite)
    },
  }
}

function socialMeta(): Plugin {
  const pages = socialPages()

  return {
    name: 'social-meta',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const entry = pageForPath(ctx.path ?? '/', pages)
        return entry ? applySocial(html, entry) : html
      },
    },
    apply: 'build',
    closeBundle() {
      const indexPath = resolve('dist/index.html')
      const homeHtml = readFileSync(indexPath, 'utf8')
      // Writing, experiment pages and the 404 are copies of the homepage shell. Person
      // markup belongs on the home page only.
      const shell = homeHtml.replace(
        /\n?[ \t]*<script type="application\/ld\+json">[\s\S]*?<\/script>/,
        '',
      )
      // GitHub Pages serves this file for unknown URLs and keeps the path,
      // so the app can render the same 404 page it uses for unknown routes.
      // Title and description are this page's own; it does not canonicalize
      // to the homepage.
      writeFileSync(resolve('dist/404.html'), applySocial(shell, notFoundPage()))
      for (const entry of [
        pages.writing,
        ...pages.essays,
        pages.experimentsIndex,
        ...pages.experiments,
      ]) {
        if (!entry.route) continue
        const dir = resolve('dist', entry.route)
        mkdirSync(dir, { recursive: true })
        writeFileSync(resolve(dir, 'index.html'), applySocial(shell, entry))
      }
      writeFileSync(resolve('dist/robots.txt'), robotsTxt())
      writeFileSync(resolve('dist/sitemap.xml'), sitemapXml(pages))

      // GitHub Pages serves resume/index.html at /resume/, but /resume (no
      // trailing slash) can 404 after a project Pages site at that path was
      // removed. Emit resume.html so /resume redirects to the styled page.
      writeFileSync(
        resolve('dist/resume.html'),
        `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="refresh" content="0;url=/resume/" />
    <link rel="canonical" href="https://omninando.com/resume/" />
    <title>Fernando Coelho — Resume</title>
    <script>location.replace('/resume/' + location.search + location.hash)</script>
  </head>
  <body>
    <p><a href="/resume/">Continue to resume</a></p>
  </body>
</html>
`
      )
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), resumeRoute(), socialMeta()],
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        resume: fileURLToPath(new URL('./resume/index.html', import.meta.url)),
      },
    },
  },
})
