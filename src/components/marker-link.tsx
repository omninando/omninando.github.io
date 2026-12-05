import { highlight, type MarkHandle } from '@highlighters/core'
import {
  useEffect,
  useRef,
  type AnchorHTMLAttributes,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { playHoverSound } from '../helpers/hover-sound'
import {
  linkActiveOptions,
  linkMarkOptions,
  syncOverlayBlend,
} from '../helpers/marker-options'
import { waitForEntrance } from '../helpers/wait-for-entrance'

type MarkerLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  children: ReactNode
}

const MarkerLink = ({
  children,
  className,
  onFocus,
  onBlur,
  onPointerEnter,
  onPointerLeave,
  ...props
}: MarkerLinkProps) => {
  const ref = useRef<HTMLAnchorElement>(null)
  const markRef = useRef<MarkHandle | null>(null)
  const activeRef = useRef(false)
  const readyRef = useRef(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return

    let cancelled = false
    let mark: MarkHandle | null = null
    let observer: MutationObserver | null = null
    let media: MediaQueryList | null = null

    const currentOptions = () =>
      activeRef.current || node.matches(':focus-visible')
        ? linkActiveOptions()
        : linkMarkOptions()

    const remount = () => {
      if (cancelled || !ref.current || !readyRef.current) return
      mark?.remove()
      mark = highlight(ref.current, currentOptions())
      mark.show()
      markRef.current = mark
      syncOverlayBlend()
    }

    const start = async () => {
      if (document.fonts?.ready) {
        await document.fonts.ready
      }
      // Wait for the page unblur before any underline appears.
      await waitForEntrance(node)
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      })
      if (cancelled) return

      readyRef.current = true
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
      mark?.remove()
      markRef.current = null
    }
  }, [])

  const showActive = () => {
    if (!ref.current || !readyRef.current) return
    activeRef.current = true
    markRef.current?.remove()
    const mark = highlight(ref.current, linkActiveOptions())
    mark.show()
    markRef.current = mark
    syncOverlayBlend()
  }

  const showResting = () => {
    if (!ref.current || !readyRef.current) return
    activeRef.current = false
    if (ref.current.matches(':focus-visible')) return
    markRef.current?.remove()
    const mark = highlight(ref.current, linkMarkOptions())
    mark.show()
    markRef.current = mark
    syncOverlayBlend()
  }

  const handleFocus = (event: FocusEvent<HTMLAnchorElement>) => {
    showActive()
    onFocus?.(event)
  }

  const handleBlur = (event: FocusEvent<HTMLAnchorElement>) => {
    showResting()
    onBlur?.(event)
  }

  const handlePointerEnter = (event: PointerEvent<HTMLAnchorElement>) => {
    playHoverSound()
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      showActive()
    }
    onPointerEnter?.(event)
  }

  const handlePointerLeave = (event: PointerEvent<HTMLAnchorElement>) => {
    showResting()
    onPointerLeave?.(event)
  }

  return (
    <a
      {...props}
      ref={ref}
      className={['marker-link', className].filter(Boolean).join(' ')}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      {children}
    </a>
  )
}

export default MarkerLink
