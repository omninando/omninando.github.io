import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { posts } from './src/writing/posts'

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

function githubPagesFallback(): Plugin {
  return {
    name: 'github-pages-spa-fallback',
    apply: 'build',
    closeBundle() {
      const indexPath = resolve('dist/index.html')
      const routes = ['writing', ...posts.map((post) => `writing/${post.slug}`)]
      for (const route of routes) {
        const dir = resolve('dist', route)
        mkdirSync(dir, { recursive: true })
        copyFileSync(indexPath, resolve(dir, 'index.html'))
      }
      // GitHub Pages serves this file for unknown URLs and keeps the path,
      // so the app can render the same 404 page it uses for unknown routes.
      copyFileSync(indexPath, resolve('dist/404.html'))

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
  plugins: [react(), tailwindcss(), resumeRoute(), githubPagesFallback()],
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        resume: fileURLToPath(new URL('./resume/index.html', import.meta.url)),
      },
    },
  },
})
