import { highlight, type MarkHandle } from '@highlighters/core'
import { useCallback, useEffect, useRef, type RefObject } from 'react'
import { scheduleBioEntrance } from './bio-marker-entrance'
import { entranceSettled } from './home-return'
import {
  linkActiveOptions,
  linkEntranceOptions,
  linkRestingOptions,
  syncOverlayBlend,
} from './marker-options'
import { waitForEntrance } from './wait-for-entrance'

type MarkerHighlightControls = {
  showActive: () => void
  showResting: (host?: HTMLElement | null) => void
}

type MarkMode = 'active' | 'resting' | 'entrance'

const RUNNING_TEXT = '.bio, .writing-body, .writing-origin, .resume-entry-title'

function inRunningText(target: HTMLElement) {
  return Boolean(target.closest(RUNNING_TEXT))
}

function paintMark(target: HTMLElement, mode: MarkMode) {
  const options =
    mode === 'active'
      ? linkActiveOptions()
      : mode === 'entrance'
        ? linkEntranceOptions()
        : linkRestingOptions()
  const mark = highlight(target, options)
  mark.show()
  syncOverlayBlend()
  return mark
}

/**
 * Paints the highlighter on `targetRef`.
 * Links in running text keep a resting stroke. On the home bio, that stroke
 * is drawn one link at a time on load. Hover and focus add a second stroke
 * on top of it, and leaving takes only that stroke away.
 * Article and résumé links stay already drawn.
 * Pass `hostRef` when the interactive element wraps the painted target
 * (e.g. a work row button around the company name).
 */
export function useMarkerHighlight(
  targetRef: RefObject<HTMLElement | null>,
  hostRef?: RefObject<HTMLElement | null>
): MarkerHighlightControls {
  const baseRef = useRef<MarkHandle | null>(null)
  const strokeRef = useRef<MarkHandle | null>(null)
  const activeRef = useRef(false)
  const readyRef = useRef(false)
  const presentedRef = useRef(false)
  const entranceCancelRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    if (!targetRef.current) return

    let cancelled = false
    let observer: MutationObserver | null = null
    let media: MediaQueryList | null = null

    const clearStroke = () => {
      strokeRef.current?.remove()
      strokeRef.current = null
    }

    const clearBase = () => {
      baseRef.current?.remove()
      baseRef.current = null
    }

    const cancelEntrance = () => {
      entranceCancelRef.current?.()
      entranceCancelRef.current = null
    }

    const ensureBase = (current: HTMLElement, animate: boolean) => {
      if (!inRunningText(current)) {
        cancelEntrance()
        clearBase()
        return
      }
      if (baseRef.current) return
      if (animate && current.closest('.bio')) {
        if (entranceCancelRef.current) return
        entranceCancelRef.current = scheduleBioEntrance(current, () => {
          if (cancelled || baseRef.current) return
          const live = targetRef.current
          if (!live?.isConnected) return
          baseRef.current = paintMark(live, 'entrance')
        })
        return
      }
      cancelEntrance()
      baseRef.current = paintMark(current, 'resting')
    }

    const addStroke = (current: HTMLElement) => {
      if (strokeRef.current) return
      strokeRef.current = paintMark(current, 'active')
    }

    const sync = (animate: boolean) => {
      const current = targetRef.current
      if (cancelled || !current || !readyRef.current) return
      if (activeRef.current) {
        ensureBase(current, animate)
        addStroke(current)
        return
      }
      clearStroke()
      ensureBase(current, animate)
    }

    const remount = () => {
      cancelEntrance()
      clearStroke()
      clearBase()
      if (!readyRef.current) return
      presentedRef.current = true
      sync(false)
    }

    let generation = 0

    const start = async () => {
      const token = ++generation
      const live = () =>
        !cancelled &&
        token === generation &&
        Boolean(targetRef.current?.isConnected)
      if (document.fonts?.ready) {
        await document.fonts.ready
      }
      if (!live()) return
      const currentHost = hostRef?.current ?? targetRef.current
      if (!currentHost) return
      await waitForEntrance(currentHost)
      if (!live()) return

      readyRef.current = true
      const hostNow = hostRef?.current ?? targetRef.current
      if (activeRef.current || hostNow?.matches(':focus-visible')) {
        activeRef.current = true
      }
      // Theme changes set presentedRef so the pencil entrance does not replay.
      // A return to home shows the marks already drawn.
      const animate = !presentedRef.current && !entranceSettled()
      presentedRef.current = true
      sync(animate)
    }

    const onTheme = () => {
      presentedRef.current = true
      remount()
    }
    // The theme toggle writes data-theme again on mount, even when the inline
    // script already set it. Chrome and Safari still notify observers for that
    // same-value write. Treating it as a theme change marked the entrance as
    // already presented, so the bio pencil never staggered.
    const onThemeAttribute = (records: MutationRecord[]) => {
      const current = document.documentElement.getAttribute('data-theme')
      if (!records.some((record) => record.oldValue !== current)) return
      onTheme()
    }
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return
      if (!targetRef.current?.closest('.bio')) return
      cancelEntrance()
      clearStroke()
      clearBase()
      readyRef.current = false
      presentedRef.current = true
      void start()
    }

    observer = new MutationObserver(onThemeAttribute)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeOldValue: true,
      attributeFilter: ['data-theme'],
    })
    media = window.matchMedia('(prefers-color-scheme: dark)')
    media.addEventListener('change', onTheme)
    window.addEventListener('pageshow', onPageShow)

    void start()

    return () => {
      cancelled = true
      readyRef.current = false
      cancelEntrance()
      observer?.disconnect()
      media?.removeEventListener('change', onTheme)
      window.removeEventListener('pageshow', onPageShow)
      clearStroke()
      clearBase()
    }
  }, [targetRef, hostRef])

  const showActive = useCallback(() => {
    const target = targetRef.current
    if (!target || !readyRef.current) return
    activeRef.current = true
    if (
      inRunningText(target) &&
      !baseRef.current &&
      !entranceCancelRef.current
    ) {
      baseRef.current = paintMark(target, 'resting')
    }
    if (strokeRef.current) return
    strokeRef.current = paintMark(target, 'active')
  }, [targetRef])

  const showResting = useCallback(
    (host?: HTMLElement | null) => {
      if (host?.matches(':focus-visible')) return
      activeRef.current = false
      strokeRef.current?.remove()
      strokeRef.current = null
      const target = targetRef.current
      if (!target || !readyRef.current || !inRunningText(target)) return
      if (baseRef.current || entranceCancelRef.current) return
      baseRef.current = paintMark(target, 'resting')
    },
    [targetRef]
  )

  return { showActive, showResting }
}
