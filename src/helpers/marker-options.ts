import type { HighlightOptions } from '@highlighters/core'

function isDarkTheme() {
  if (typeof document === 'undefined') return false
  const theme = document.documentElement.dataset.theme
  if (theme === 'dark') return true
  if (theme === 'light') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

/** Resting + hover link mark: full highlighter stroke behind the word. */
export function linkMarkOptions(): HighlightOptions {
  const dark = isDarkTheme()
  return {
    markType: 'highlight',
    color: dark ? '#5a5a5a' : '#c8c8c8',
    opacity: dark ? 0.9 : 0.85,
    blendMode: dark ? 'screen' : 'multiply',
    tip: {
      type: 'chisel',
      width: 16,
      thickness: 12,
      angle: -9,
      overshoot: 2.5,
      overshootJitter: 1.6,
      angleJitter: 5,
    },
    ink: {
      flow: 0.82,
      viscosity: 0.32,
      feathering: 0.58,
      streakiness: 0.42,
      dryout: 0.12,
      startEndBuildup: 0.24,
      flowFade: 0.4,
    },
    edge: {
      waviness: 1.6,
      frequency: 12,
      roughness: 0.85,
      cap: 'round',
      radius: 3,
    },
    paper: { absorbency: 0.45 },
    renderer: 'svg',
    // Instant paint — draw animation was easy to miss / stall.
    animation: { draw: false },
    seed: 17,
  }
}

/** Keyboard focus: heavier marker stroke. */
export function linkFocusOptions(): HighlightOptions {
  const dark = isDarkTheme()
  return {
    ...linkMarkOptions(),
    color: dark ? '#7a7a7a' : '#b0b0b0',
    opacity: 1,
    tip: {
      type: 'chisel',
      width: 17,
      thickness: 13,
      angle: -11,
      overshoot: 3,
      overshootJitter: 2,
      angleJitter: 6,
    },
    edge: {
      waviness: 1.75,
      frequency: 11,
      roughness: 0.92,
      cap: 'round',
      radius: 3.5,
    },
    seed: 29,
  }
}

export const linkUnderlineOptions = linkMarkOptions
