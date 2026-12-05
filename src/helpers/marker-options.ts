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

/** Default link mark: imperfect highlighter stroke through the text. */
export function linkMarkOptions(): HighlightOptions {
  const dark = isDarkTheme()
  return {
    markType: 'highlight',
    color: dark ? 'rgb(255 255 255 / 32%)' : 'rgb(0 0 0 / 20%)',
    opacity: 1,
    blendMode: dark ? 'screen' : 'multiply',
    tip: {
      type: 'chisel',
      width: 18,
      thickness: 11,
      angle: -11,
      overshoot: 3.2,
      overshootJitter: 2.2,
      angleJitter: 6,
    },
    ink: {
      flow: 0.78,
      viscosity: 0.34,
      feathering: 0.62,
      streakiness: 0.5,
      dryout: 0.16,
      startEndBuildup: 0.26,
      flowFade: 0.45,
    },
    edge: {
      waviness: 1.7,
      frequency: 11,
      roughness: 0.88,
      cap: 'round',
      radius: 3,
    },
    paper: { absorbency: 0.48 },
    renderer: 'svg',
    animation: {
      draw: !prefersReducedMotion(),
      duration: 520,
      easing: 'ease-out',
      direction: 'left-to-right',
      stagger: 0,
      trigger: 'immediate',
    },
    seed: 17,
  }
}

/** Keyboard focus: a slightly heavier marker stroke. */
export function linkFocusOptions(): HighlightOptions {
  return {
    ...linkMarkOptions(),
    color: isDarkTheme() ? 'rgb(255 255 255 / 40%)' : 'rgb(0 0 0 / 28%)',
    tip: {
      type: 'chisel',
      width: 19,
      thickness: 13,
      angle: -13,
      overshoot: 3.6,
      overshootJitter: 2.4,
      angleJitter: 7,
    },
    ink: {
      flow: 0.82,
      viscosity: 0.3,
      feathering: 0.68,
      streakiness: 0.55,
      dryout: 0.14,
      startEndBuildup: 0.28,
      flowFade: 0.4,
    },
    edge: {
      waviness: 1.85,
      frequency: 10,
      roughness: 0.95,
      cap: 'round',
      radius: 3.5,
    },
    seed: 29,
  }
}

/** @deprecated use linkMarkOptions */
export const linkUnderlineOptions = linkMarkOptions
