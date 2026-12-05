import { copyFileSync, mkdirSync } from 'node:fs'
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
      copyFileSync(indexPath, resolve('dist/404.html'))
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
