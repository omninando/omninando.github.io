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

/** Hover / focus: full highlighter band, drawn start → end. */
export function linkActiveOptions(): HighlightOptions {
  const dark = isDarkTheme()
  const reduce = prefersReducedMotion()
  return {
    renderer: 'svg',
    paper: { absorbency: 0.45 },
    markType: 'highlight',
    // Light: soft graphite on paper. Dark: light ink on charcoal.
    color: dark ? '#e8e8e8' : '#c8c8c8',
    opacity: dark ? 0.55 : 0.9,
    blendMode: dark ? 'screen' : 'multiply',
    tip: {
      type: 'chisel',
      width: 17,
      thickness: 13,
      angle: -10,
      overshoot: 3,
      overshootJitter: 2,
      angleJitter: 6,
    },
    ink: {
      flow: 0.85,
      viscosity: 0.3,
      feathering: 0.62,
      streakiness: 0.48,
      dryout: 0.12,
      startEndBuildup: 0.26,
      flowFade: 0.4,
    },
    edge: {
      waviness: 1.7,
      frequency: 11,
      roughness: 0.9,
      cap: 'round',
      radius: 3.5,
    },
    animation: {
      draw: !reduce,
      // Marker swipe: short + near-constant tip speed, light settle at the end.
      duration: 140,
      easing: 'cubic-bezier(0.25, 0, 0.15, 1)',
      direction: 'left-to-right',
      stagger: 0,
      trigger: 'immediate',
      repeat: false,
    },
    seed: 29,
  }
}

/** Sync the shared overlay blend with the current theme. */
export function syncOverlayBlend() {
  const overlay = document.querySelector<HTMLElement>(
    '[data-highlighters-overlay]'
  )
  if (!overlay) return
  overlay.style.zIndex = '2'
  overlay.style.mixBlendMode = isDarkTheme() ? 'screen' : 'multiply'
}

/** @deprecated use linkActiveOptions */
export const linkFocusOptions = linkActiveOptions
