export function isResumePath(pathname = window.location.pathname) {
  const path = pathname.replace(/\/+$/, '') || '/'
  return path === '/resume' || path === '/resume/index.html'
}
