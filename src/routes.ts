function normalizePath(pathname: string) {
  return pathname.replace(/\/+$/, '') || '/'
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
