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

function pencil(dark: boolean): HighlightOptions {
  return {
    renderer: 'svg',
    paper: { absorbency: 0.45 },
    // Light: graphite multiply. Dark: warm chalk wash (normal — avoids milky screen glow).
    color: dark ? '#d8d0c2' : '#c8c8c8',
    opacity: dark ? 0.28 : 0.9,
    blendMode: dark ? 'normal' : 'multiply',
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
    seed: 29,
  }
}

function draw(reduce: boolean, direction: 'left-to-right' | 'right-to-left') {
  return {
    draw: !reduce,
    duration: 180,
    easing: 'cubic-bezier(0.5, 0, 0.2, 1)',
    direction,
    stagger: 0,
    trigger: 'immediate' as const,
    repeat: false,
  }
}

/** Hover / focus on a link with no resting mark. */
export function linkActiveOptions(): HighlightOptions {
  return {
    ...pencil(isDarkTheme()),
    markType: 'highlight',
    animation: draw(prefersReducedMotion(), 'left-to-right'),
  }
}

/** Resting cue in running text: the first marker, already drawn. */
export function linkRestingOptions(): HighlightOptions {
  return {
    ...pencil(isDarkTheme()),
    markType: 'highlight',
    animation: {
      draw: false,
      duration: 0,
      easing: 'linear',
      direction: 'left-to-right',
      stagger: 0,
      trigger: 'immediate',
      repeat: false,
    },
  }
}

/**
 * Second marker on top of the resting stroke.
 * Opposite chisel, a longer reach, and a different edge, so it is not the same stamp.
 */
export function linkPassOptions(): HighlightOptions {
  const dark = isDarkTheme()
  return {
    ...pencil(dark),
    seed: 1402,
    markType: 'highlight',
    tip: {
      type: 'chisel',
      width: 24,
      thickness: 6,
      angle: 32,
      overshoot: 10,
      overshootJitter: 6,
      angleJitter: 10,
    },
    edge: {
      waviness: 4.6,
      frequency: 17,
      roughness: 1.6,
      cap: 'round',
      radius: 1.5,
    },
    ink: {
      flow: 0.62,
      viscosity: 0.55,
      feathering: 0.35,
      streakiness: 0.78,
      dryout: 0.42,
      startEndBuildup: 0.55,
      flowFade: 0.72,
    },
    animation: draw(prefersReducedMotion(), 'right-to-left'),
  }
}

/** Sync the shared overlay blend with the current theme. */
export function syncOverlayBlend() {
  const overlay = document.querySelector<HTMLElement>(
    '[data-highlighters-overlay]'
  )
  if (!overlay) return
  overlay.style.zIndex = '2'
  overlay.style.mixBlendMode = isDarkTheme() ? 'normal' : 'multiply'
}

/** @deprecated use linkActiveOptions */
export const linkFocusOptions = linkActiveOptions
