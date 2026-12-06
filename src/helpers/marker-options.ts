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

/** Same length as the hover pencil, so a load mark and a hover mark are one stroke. */
export const PENCIL_DRAW_MS = 180

function pencil(dark: boolean): HighlightOptions {
  return {
    renderer: 'svg',
    paper: { absorbency: 0.45 },
    // Light: pastel ochre multiply. Dark: deep ochre wash (normal — avoids milky screen glow).
    // Dark trades lightness for saturation: a lighter wash fails 4.5:1 for muted text it overlaps.
    color: dark ? '#b47c14' : '#eed697',
    opacity: dark ? 0.48 : 0.9,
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

/** Hover / focus: a second pass of the pencil, drawn start → end. */
export function linkActiveOptions(): HighlightOptions {
  const reduce = prefersReducedMotion()
  return {
    ...pencil(isDarkTheme()),
    // Different wobble from the resting mark, so the pass reads as another stroke.
    seed: 71,
    markType: 'highlight',
    animation: {
      draw: !reduce,
      // Pencil stroke: tip hesitation, then commit through the word.
      duration: PENCIL_DRAW_MS,
      easing: 'cubic-bezier(0.5, 0, 0.2, 1)',
      direction: 'left-to-right',
      stagger: 0,
      trigger: 'immediate',
      repeat: false,
    },
  }
}

/** Resting cue in running text: the same highlighter, already drawn. */
export function linkRestingOptions(): HighlightOptions {
  return {
    ...linkActiveOptions(),
    seed: 29,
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
 * First paint of a home-page bio link: the resting pencil, drawn start → end.
 * Articles and the résumé keep {@link linkRestingOptions} (already drawn).
 */
export function linkEntranceOptions(): HighlightOptions {
  const stroke = linkActiveOptions().animation
  return {
    ...linkRestingOptions(),
    animation: stroke
      ? { ...stroke, draw: !prefersReducedMotion() }
      : undefined,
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
