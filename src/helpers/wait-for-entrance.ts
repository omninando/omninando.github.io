import { entranceSettled } from './home-return'

type Phase = 'pending' | 'running' | 'done'

const phase = new WeakMap<HTMLElement, Phase>()
const grace = new WeakMap<HTMLElement, { frames: number; at: number }>()
const inflight = new WeakMap<HTMLElement, Promise<void>>()

const GRACE_FRAMES = 3
const STABLE_PX = 0.5
const MAX_WAIT_MS = 4000

function noEntrance() {
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    entranceSettled()
  )
}

function localStylesheetsReady() {
  let sawLocal = false
  for (const sheet of document.styleSheets) {
    if (sheet.href) {
      try {
        if (new URL(sheet.href).origin !== location.origin) continue
      } catch {
        continue
      }
    }
    sawLocal = true
    try {
      void sheet.cssRules
    } catch {
      return false
    }
  }
  return sawLocal
}

function isIdentityTransform(transform: string) {
  if (transform === 'none') return true
  const match = /^matrix\(([^)]+)\)$/.exec(transform)
  if (!match?.[1]) return false
  const [a, b, c, d, tx, ty] = match[1]
    .split(',')
    .map((value) => Number.parseFloat(value))
  return a === 1 && b === 0 && c === 0 && d === 1 && tx === 0 && ty === 0
}

function isBlockEnter(animation: Animation) {
  const named = animation as Animation & { animationName?: string }
  return named.animationName === 'block-enter'
}

function blockEnterRunning(enter: HTMLElement) {
  for (const animation of enter.getAnimations?.() ?? []) {
    if (!isBlockEnter(animation)) continue
    if (animation.playState === 'running') return true
  }
  return false
}

function blockEnterFinished(enter: HTMLElement) {
  for (const animation of enter.getAnimations?.() ?? []) {
    if (!isBlockEnter(animation)) continue
    if (animation.playState === 'finished' || animation.playState === 'idle')
      return true
  }
  return false
}

function declaresBlockEnter(enter: HTMLElement) {
  return getComputedStyle(enter)
    .animationName.split(',')
    .some((name) => name.trim() === 'block-enter')
}

function visuallyStill(enter: HTMLElement) {
  const style = getComputedStyle(enter)
  return style.filter === 'none' && isIdentityTransform(style.transform)
}

function noteGrace(enter: HTMLElement) {
  const now = performance.now()
  const prev = grace.get(enter)
  if (!prev) {
    grace.set(enter, { frames: 1, at: now })
    return 1
  }
  if (now - prev.at < 12) return prev.frames
  const frames = prev.frames + 1
  grace.set(enter, { frames, at: now })
  return frames
}

/**
 * Block-enter unblur is filter + translate. Those don't change layout size, so a
 * mark measured mid-animation keeps the shifted box. Track the animation until
 * the text is actually still, and don't treat "not started yet" as finished.
 */
function syncPhase(enter: HTMLElement): Phase {
  if (noEntrance()) return 'done'
  if (!document.documentElement.classList.contains('app-ready'))
    return 'pending'

  const current = phase.get(enter) ?? 'pending'
  const running = blockEnterRunning(enter)
  const still = visuallyStill(enter)

  if (running || (declaresBlockEnter(enter) && !still)) {
    phase.set(enter, 'running')
    return 'running'
  }

  if (current === 'running' && still && !running) {
    phase.set(enter, 'done')
    return 'done'
  }

  if (still && blockEnterFinished(enter)) {
    phase.set(enter, 'done')
    return 'done'
  }

  if (current === 'done') return 'done'

  // No animation is declared yet. Wait until local CSS is in, then a few frames,
  // so a late stylesheet cannot start the unblur after we have already measured.
  if (!localStylesheetsReady()) return current

  if (current === 'pending' && still && !declaresBlockEnter(enter)) {
    if (noteGrace(enter) >= GRACE_FRAMES) {
      phase.set(enter, 'done')
      return 'done'
    }
  }

  return current
}

/** The node can be measured: its entrance block is still, or it has none. */
export function markLayoutReady(node: HTMLElement) {
  if (!node.isConnected) return false
  if (noEntrance()) return true
  const enter = node.closest<HTMLElement>('[data-enter]')
  if (!enter) return document.documentElement.classList.contains('app-ready')
  return (
    syncPhase(enter) === 'done' &&
    visuallyStill(enter) &&
    !blockEnterRunning(enter)
  )
}

type Box = { left: number; top: number; width: number; height: number }

function boxOf(node: HTMLElement): Box | null {
  const rect = node.getBoundingClientRect()
  if (rect.width < 1 && rect.height < 1) return null
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
  }
}

function sameBox(a: Box, b: Box) {
  return (
    Math.abs(a.left - b.left) <= STABLE_PX &&
    Math.abs(a.top - b.top) <= STABLE_PX &&
    Math.abs(a.width - b.width) <= STABLE_PX &&
    Math.abs(a.height - b.height) <= STABLE_PX
  )
}

function waitUntilStable(node: HTMLElement) {
  return new Promise<void>((resolve) => {
    let previous: Box | null = null
    const started = performance.now()

    const tick = () => {
      if (!node.isConnected || performance.now() - started > MAX_WAIT_MS) {
        resolve()
        return
      }
      const ready = markLayoutReady(node)
      const box = ready ? boxOf(node) : null
      if (box && previous && sameBox(box, previous)) {
        resolve()
        return
      }
      previous = box
      requestAnimationFrame(tick)
    }

    requestAnimationFrame(tick)
  })
}

/**
 * Resolve once `node` is in its final layout. Home bio paragraphs unblur with
 * filter and translateY; measuring a mark before that sticks it in the margin.
 * Two settled frames in a row, so the sample is not the last blurred frame.
 * Reduced motion and a return to home have no unblur, so it resolves immediately.
 */
export function waitForEntrance(node: HTMLElement) {
  if (noEntrance()) return Promise.resolve()
  const key = node.closest<HTMLElement>('[data-enter]') ?? node
  const existing = inflight.get(key)
  if (existing) return existing

  const promise = waitUntilStable(key).finally(() => {
    inflight.delete(key)
  })
  inflight.set(key, promise)
  return promise
}
