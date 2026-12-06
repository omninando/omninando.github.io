import { isHomePath } from '../routes'

const SETTLED = 'entrance-settled'

function navigationType() {
  const [entry] = performance.getEntriesByType(
    'navigation'
  ) as PerformanceNavigationTiming[]
  return entry?.type
}

function cameFromSubpage() {
  if (!document.referrer) return false
  try {
    const from = new URL(document.referrer)
    return from.origin === location.origin && !isHomePath(from.pathname)
  } catch {
    return false
  }
}

/**
 * Home plays its entrance only on a fresh load: a new visit, a typed URL or a
 * reload. Coming back from a subpage, by link or by back/forward, shows home
 * settled: no unblur and the bio marks already drawn.
 */
function isReturnToHome() {
  if (!isHomePath()) return false
  const type = navigationType()
  if (type === 'reload') return false
  if (type === 'back_forward') return true
  return cameFromSubpage()
}

/** Call before hydration, so the first frame is already settled. */
export function settleHomeOnReturn() {
  if (isReturnToHome()) document.documentElement.classList.add(SETTLED)
  // A back/forward cache restore is always a return.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && isHomePath()) {
      document.documentElement.classList.add(SETTLED)
    }
  })
}

export function entranceSettled() {
  return document.documentElement.classList.contains(SETTLED)
}
