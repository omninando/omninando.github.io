import { PENCIL_DRAW_MS } from './marker-options'

const BIO_LINK = '.bio .marker-link'

type JobState = 'waiting' | 'drawing' | 'done' | 'cancelled'

type Job = {
  target: HTMLElement
  paint: () => void
  state: JobState
}

const jobs: Job[] = []
let hold: ReturnType<typeof setTimeout> | null = null
let pumpQueued = false

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function byDocumentOrder(a: HTMLElement, b: HTMLElement) {
  if (a === b) return 0
  const position = a.compareDocumentPosition(b)
  if (position & Node.DOCUMENT_POSITION_FOLLOWING) return -1
  return 1
}

function latestJob(link: HTMLElement) {
  for (let index = jobs.length - 1; index >= 0; index -= 1) {
    if (jobs[index]?.target === link) return jobs[index]
  }
  return undefined
}

/** An earlier bio link has not taken its turn yet. */
function earlierStillPending(target: HTMLElement) {
  const links = document.querySelectorAll<HTMLElement>(BIO_LINK)
  for (const link of links) {
    if (link === target) return false
    const job = latestJob(link)
    if (!job || job.state === 'waiting' || job.state === 'drawing') return true
  }
  return false
}

function pump() {
  if (hold !== null) return
  const waiting = jobs
    .filter((job) => job.state === 'waiting')
    .sort((a, b) => byDocumentOrder(a.target, b.target))
  const next = waiting.find((job) => !earlierStillPending(job.target))
  if (!next) return
  next.state = 'drawing'
  try {
    next.paint()
  } catch {
    next.state = 'cancelled'
  }
  hold = window.setTimeout(() => {
    hold = null
    if (next.state === 'drawing') next.state = 'done'
    pump()
  }, PENCIL_DRAW_MS)
}

function pumpSoon() {
  if (pumpQueued) return
  pumpQueued = true
  queueMicrotask(() => {
    pumpQueued = false
    if (hold !== null) return
    pump()
  })
}

/**
 * Draw the home-page bio marks one pencil stroke at a time.
 * The next link starts only after the previous stroke's duration.
 * Reduced motion paints immediately. Cancel on unmount or theme change.
 */
export function scheduleBioEntrance(target: HTMLElement, paint: () => void) {
  if (prefersReducedMotion()) {
    paint()
    return () => {}
  }

  const job: Job = { target, paint, state: 'waiting' }
  jobs.push(job)
  pump()

  return () => {
    const wasDrawing = job.state === 'drawing'
    if (job.state === 'waiting' || job.state === 'drawing') {
      job.state = 'cancelled'
    }
    if (!wasDrawing || hold === null) return
    window.clearTimeout(hold)
    hold = null
    pumpSoon()
  }
}
