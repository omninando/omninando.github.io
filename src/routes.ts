import { getPost } from './writing/posts'

function currentPath(pathname?: string) {
  if (pathname != null) return pathname
  if (typeof window === 'undefined') return '/'
  return window.location.pathname
}

function normalizePath(pathname: string) {
  return pathname.replace(/\/+$/, '') || '/'
}

export function isHomePath(pathname?: string) {
  const path = normalizePath(currentPath(pathname))
  return path === '/' || path === '/index.html'
}

export function isResumePath(pathname?: string) {
  const path = normalizePath(currentPath(pathname))
  return path === '/resume' || path === '/resume/index.html'
}

export function writingRoute(pathname?: string) {
  const path = normalizePath(currentPath(pathname))
  if (path === '/writing') return { slug: null }
  if (path.startsWith('/writing/')) {
    return { slug: decodeURIComponent(path.slice('/writing/'.length)) }
  }
  return null
}

export function isKnownPath(pathname?: string) {
  if (isHomePath(pathname) || isResumePath(pathname)) return true
  const writing = writingRoute(pathname)
  if (!writing) return false
  if (!writing.slug) return true
  return Boolean(getPost(writing.slug))
}
