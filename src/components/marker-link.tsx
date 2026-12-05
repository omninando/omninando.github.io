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
import { linkActiveOptions, syncOverlayBlend } from '../helpers/marker-options'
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
    let observer: MutationObserver | null = null
    let media: MediaQueryList | null = null

    const remountActive = () => {
      if (cancelled || !ref.current || !readyRef.current || !activeRef.current) {
        return
      }
      markRef.current?.remove()
      const mark = highlight(ref.current, linkActiveOptions())
      mark.show()
      markRef.current = mark
      syncOverlayBlend()
    }

    const start = async () => {
      if (document.fonts?.ready) {
        await document.fonts.ready
      }
      // Wait for entrance so hover geometry isn't painted mid-unblur.
      await waitForEntrance(node)
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      })
      if (cancelled) return

      readyRef.current = true
      if (activeRef.current || node.matches(':focus-visible')) {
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
    if (!ref.current) return
    activeRef.current = false
    if (ref.current.matches(':focus-visible')) return
    markRef.current?.remove()
    markRef.current = null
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
