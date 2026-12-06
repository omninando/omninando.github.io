import { getPost } from './writing/posts'

function normalizePath(pathname: string) {
  return pathname.replace(/\/+$/, '') || '/'
}

export function isHomePath(pathname = window.location.pathname) {
  const path = normalizePath(pathname)
  return path === '/' || path === '/index.html'
}

export function isResumePath(pathname = window.location.pathname) {
  const path = normalizePath(pathname)
  return path === '/resume' || path === '/resume/index.html'
}

export function writingRoute(pathname = window.location.pathname) {
  const path = normalizePath(pathname)
  if (path === '/writing') return { slug: null }
  if (path.startsWith('/writing/')) {
    return { slug: decodeURIComponent(path.slice('/writing/'.length)) }
  }
  return null
}

export function isKnownPath(pathname = window.location.pathname) {
  if (isHomePath(pathname) || isResumePath(pathname)) return true
  const writing = writingRoute(pathname)
  if (!writing) return false
  if (!writing.slug) return true
  return Boolean(getPost(writing.slug))
}
