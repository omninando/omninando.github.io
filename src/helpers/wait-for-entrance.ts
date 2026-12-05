function animationRemaining(element: HTMLElement) {
  const style = getComputedStyle(element)
  if (style.animationName === 'none') return 0

  const duration = style.animationDuration
    .split(',')
    .map((value) => parseFloat(value) || 0)
  const delay = style.animationDelay
    .split(',')
    .map((value) => parseFloat(value) || 0)
  const longest = Math.max(
    0,
    ...duration.map((ms, index) => (ms + (delay[index] ?? delay[0] ?? 0)) * 1000)
  )
  return longest
}

/** Wait until a data-enter ancestor finishes its entrance animation. */
export function waitForEntrance(node: HTMLElement) {
  const enter = node.closest<HTMLElement>('[data-enter]')
  if (!enter) return Promise.resolve()

  const remaining = animationRemaining(enter)
  if (remaining <= 0) return Promise.resolve()

  return new Promise<void>((resolve) => {
    let settled = false
    const done = () => {
      if (settled) return
      settled = true
      enter.removeEventListener('animationend', done)
      resolve()
    }
    enter.addEventListener('animationend', done)
    window.setTimeout(done, remaining + 80)
  })
}
