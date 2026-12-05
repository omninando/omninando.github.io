import { highlight, type MarkHandle } from '@highlighters/core'
import { useCallback, useEffect, useRef, type RefObject } from 'react'
import { linkActiveOptions, syncOverlayBlend } from './marker-options'
import { waitForEntrance } from './wait-for-entrance'

type MarkerHighlightControls = {
  showActive: () => void
  showResting: (host?: HTMLElement | null) => void
}

/**
 * Paints the hover/focus highlighter on `targetRef`.
 * Pass `hostRef` when the interactive element wraps the painted target
 * (e.g. a work row button around the company name).
 */
export function useMarkerHighlight(
  targetRef: RefObject<HTMLElement | null>,
  hostRef?: RefObject<HTMLElement | null>
): MarkerHighlightControls {
  const markRef = useRef<MarkHandle | null>(null)
  const activeRef = useRef(false)
  const readyRef = useRef(false)

  useEffect(() => {
    const target = targetRef.current
    if (!target) return

    const host = hostRef?.current ?? target
    let cancelled = false
    let observer: MutationObserver | null = null
    let media: MediaQueryList | null = null

    const remountActive = () => {
      if (
        cancelled ||
        !targetRef.current ||
        !readyRef.current ||
        !activeRef.current
      ) {
        return
      }
      markRef.current?.remove()
      const mark = highlight(targetRef.current, linkActiveOptions())
      mark.show()
      markRef.current = mark
      syncOverlayBlend()
    }

    const start = async () => {
      if (document.fonts?.ready) {
        await document.fonts.ready
      }
      await waitForEntrance(host)
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      })
      if (cancelled) return

      readyRef.current = true
      if (activeRef.current || host.matches(':focus-visible')) {
        activeRef.current = true
        remountActive()
      }
    }

    const onTheme = () => remountActive()
    observer = new MutationObserver(onTheme)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    })
    media = window.matchMedia('(prefers-color-scheme: dark)')
    media.addEventListener('change', onTheme)

    void start()

    return () => {
      cancelled = true
      readyRef.current = false
      observer?.disconnect()
      media?.removeEventListener('change', onTheme)
      markRef.current?.remove()
      markRef.current = null
    }
  }, [targetRef, hostRef])

  const showActive = useCallback(() => {
    if (!targetRef.current || !readyRef.current) return
    activeRef.current = true
    markRef.current?.remove()
    const mark = highlight(targetRef.current, linkActiveOptions())
    mark.show()
    markRef.current = mark
    syncOverlayBlend()
  }, [targetRef])

  const showResting = useCallback(
    (host?: HTMLElement | null) => {
      activeRef.current = false
      if (host?.matches(':focus-visible')) return
      markRef.current?.remove()
      markRef.current = null
    },
    []
  )

  return { showActive, showResting }
}
