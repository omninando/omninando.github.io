import { highlight, type MarkHandle } from '@highlighters/core'
import { useCallback, useEffect, useRef, type RefObject } from 'react'
import {
  linkActiveOptions,
  linkRestingOptions,
  syncOverlayBlend,
} from './marker-options'
import { waitForEntrance } from './wait-for-entrance'

type MarkerHighlightControls = {
  showActive: () => void
  showResting: (host?: HTMLElement | null) => void
}

const RUNNING_TEXT = '.bio, .writing-body, .writing-origin, .resume-entry-title'

function inRunningText(target: HTMLElement) {
  return Boolean(target.closest(RUNNING_TEXT))
}

function paintMark(target: HTMLElement, active: boolean) {
  const mark = highlight(
    target,
    active ? linkActiveOptions() : linkRestingOptions()
  )
  mark.show()
  syncOverlayBlend()
  return mark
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

    const remount = () => {
      const current = targetRef.current
      if (cancelled || !current || !readyRef.current) return
      const active = activeRef.current
      if (!active && !inRunningText(current)) {
        markRef.current?.remove()
        markRef.current = null
        return
      }
      markRef.current?.remove()
      markRef.current = paintMark(current, active)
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
      }
      remount()
    }

    const onTheme = () => remount()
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
    const target = targetRef.current
    if (!target || !readyRef.current) return
    activeRef.current = true
    markRef.current?.remove()
    markRef.current = paintMark(target, true)
  }, [targetRef])

  const showResting = useCallback(
    (host?: HTMLElement | null) => {
      if (host?.matches(':focus-visible')) return
      activeRef.current = false
      const target = targetRef.current
      markRef.current?.remove()
      markRef.current = null
      if (!target || !readyRef.current || !inRunningText(target)) return
      markRef.current = paintMark(target, false)
    },
    [targetRef]
  )

  return { showActive, showResting }
}
