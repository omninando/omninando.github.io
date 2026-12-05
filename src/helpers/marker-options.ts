import type { HighlightOptions } from '@highlighters/core'

function isDarkTheme() {
  if (typeof document === 'undefined') return false
  const theme = document.documentElement.dataset.theme
  if (theme === 'dark') return true
  if (theme === 'light') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

const sharedInk = {
  flow: 0.75,
  viscosity: 0.4,
  feathering: 0.55,
  streakiness: 0.4,
  dryout: 0.12,
  startEndBuildup: 0.2,
  flowFade: 0.45,
} as const

const sharedEdge = {
  waviness: 1.4,
  frequency: 14,
  roughness: 0.7,
  cap: 'round' as const,
  radius: 2.5,
}

/** Resting link mark: imperfect highlighter underline (anirudh "people" stroke). */
export function linkMarkOptions(): HighlightOptions {
  const dark = isDarkTheme()
  return {
    markType: 'underline',
    color: dark ? 'rgb(255 255 255 / 42%)' : 'rgb(0 0 0 / 28%)',
    opacity: 1,
    blendMode: dark ? 'screen' : 'multiply',
    tip: {
      type: 'chisel',
      width: 15,
      thickness: 6,
      angle: 8,
      overshoot: 2.2,
      overshootJitter: 1.6,
      angleJitter: 5,
    },
    ink: { ...sharedInk, feathering: 0.6, streakiness: 0.45 },
    edge: { ...sharedEdge, waviness: 1.55, roughness: 0.8, frequency: 12 },
    paper: { absorbency: 0.4 },
    renderer: 'svg',
    animation: {
      draw: !prefersReducedMotion(),
      duration: 420,
      easing: 'ease-out',
      direction: 'left-to-right',
      stagger: 0,
      trigger: 'immediate',
    },
    seed: 17,
  }
}

/** Keyboard focus: full highlighter band behind the word. */
export function linkFocusOptions(): HighlightOptions {
  const dark = isDarkTheme()
  return {
    markType: 'highlight',
    color: dark ? 'rgb(255 255 255 / 34%)' : 'rgb(0 0 0 / 22%)',
    opacity: 1,
    blendMode: dark ? 'screen' : 'multiply',
    tip: {
      type: 'chisel',
      width: 18,
      thickness: 12,
      angle: -10,
      overshoot: 2.8,
      overshootJitter: 1.8,
      angleJitter: 5,
    },
    ink: {
      ...sharedInk,
      feathering: 0.62,
      streakiness: 0.48,
    },
    edge: {
      ...sharedEdge,
      waviness: 1.55,
      roughness: 0.82,
    },
    paper: { absorbency: 0.45 },
    renderer: 'svg',
    animation: {
      draw: !prefersReducedMotion(),
      duration: 280,
      easing: 'ease-out',
      direction: 'left-to-right',
      stagger: 0,
      trigger: 'immediate',
    },
    seed: 29,
  }
}

export const linkUnderlineOptions = linkMarkOptions
