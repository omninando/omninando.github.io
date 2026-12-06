import { highlight, type MarkHandle } from '@highlighters/core'
import { useCallback, useEffect, useRef, type RefObject } from 'react'
import {
  linkActiveOptions,
  linkPassOptions,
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

type MarkLayer = 'rest' | 'pass' | 'solo'

function paintMark(target: HTMLElement, layer: MarkLayer) {
  const options =
    layer === 'rest'
      ? linkRestingOptions()
      : layer === 'pass'
        ? linkPassOptions()
        : linkActiveOptions()
  const mark = highlight(target, options)
  mark.show()
  syncOverlayBlend()
  return mark
}

/**
 * Paints the highlighter on `targetRef`.
 * Links in running text keep a resting stroke. Hover and focus add a second
 * stroke on top of it, and leaving takes only that stroke away.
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

  useEffect(() => {
    const target = targetRef.current
    if (!target) return

    const host = hostRef?.current ?? target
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

    const ensureBase = (current: HTMLElement) => {
      if (!inRunningText(current)) {
        clearBase()
        return
      }
      if (baseRef.current) return
      baseRef.current = paintMark(current, 'rest')
    }

    const addStroke = (current: HTMLElement) => {
      if (strokeRef.current) return
      strokeRef.current = paintMark(
        current,
        inRunningText(current) ? 'pass' : 'solo'
      )
    }

    const sync = () => {
      const current = targetRef.current
      if (cancelled || !current || !readyRef.current) return
      if (activeRef.current) {
        ensureBase(current)
        addStroke(current)
        return
      }
      clearStroke()
      ensureBase(current)
    }

    const remount = () => {
      clearStroke()
      clearBase()
      sync()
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
      sync()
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
      clearStroke()
      clearBase()
    }
  }, [targetRef, hostRef])

  const showActive = useCallback(() => {
    const target = targetRef.current
    if (!target || !readyRef.current) return
    activeRef.current = true
    if (inRunningText(target) && !baseRef.current) {
      baseRef.current = paintMark(target, 'rest')
    }
    if (strokeRef.current) return
    strokeRef.current = paintMark(
      target,
      inRunningText(target) ? 'pass' : 'solo'
    )
  }, [targetRef])

  const showResting = useCallback(
    (host?: HTMLElement | null) => {
      if (host?.matches(':focus-visible')) return
      activeRef.current = false
      strokeRef.current?.remove()
      strokeRef.current = null
      const target = targetRef.current
      if (!target || !readyRef.current || !inRunningText(target)) return
      if (baseRef.current) return
      baseRef.current = paintMark(target, 'rest')
    },
    [targetRef]
  )

  return { showActive, showResting }
}
