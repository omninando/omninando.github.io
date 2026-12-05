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
  linkFocusOptions,
  linkMarkOptions,
} from '../helpers/marker-options'
import { waitForEntrance } from '../helpers/wait-for-entrance'

type MarkerLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  children: ReactNode
}

function ensureOverlayOnTop() {
  const overlay = document.querySelector<HTMLElement>(
    '[data-highlighters-overlay]'
  )
  if (overlay) {
    overlay.style.zIndex = '2'
  }
}

const MarkerLink = ({
  children,
  className,
  onFocus,
  onBlur,
  onPointerEnter,
  ...props
}: MarkerLinkProps) => {
  const ref = useRef<HTMLAnchorElement>(null)
  const markRef = useRef<MarkHandle | null>(null)

  useEffect(() => {
    const node = ref.current
    if (!node) return

    let cancelled = false
    let mark: MarkHandle | null = null
    let observer: MutationObserver | null = null
    let media: MediaQueryList | null = null

    const options = () =>
      node.matches(':focus-visible') ? linkFocusOptions() : linkMarkOptions()

    const remount = () => {
      if (cancelled || !ref.current) return
      mark?.remove()
      mark = highlight(ref.current, options())
      mark.show()
      markRef.current = mark
      ensureOverlayOnTop()
    }

    const start = async () => {
      if (document.fonts?.ready) {
        await document.fonts.ready
      }
      if (cancelled) return

      // Visible immediately (may be slightly offset during entrance).
      remount()

      await waitForEntrance(node)
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      })
      if (cancelled) return

      // Fresh geometry after translateY settles.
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
      observer?.disconnect()
      media?.removeEventListener('change', onTheme)
      mark?.remove()
      markRef.current = null
    }
  }, [])

  const handleFocus = (event: FocusEvent<HTMLAnchorElement>) => {
    if (!ref.current) return
    markRef.current?.remove()
    const mark = highlight(ref.current, linkFocusOptions())
    mark.show()
    markRef.current = mark
    ensureOverlayOnTop()
    onFocus?.(event)
  }

  const handleBlur = (event: FocusEvent<HTMLAnchorElement>) => {
    if (!ref.current) return
    markRef.current?.remove()
    const mark = highlight(ref.current, linkMarkOptions())
    mark.show()
    markRef.current = mark
    ensureOverlayOnTop()
    onBlur?.(event)
  }

  const handlePointerEnter = (event: PointerEvent<HTMLAnchorElement>) => {
    playHoverSound()
    onPointerEnter?.(event)
  }

  return (
    <a
      {...props}
      ref={ref}
      className={['marker-link', className].filter(Boolean).join(' ')}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onPointerEnter={handlePointerEnter}
    >
      {children}
    </a>
  )
}

export default MarkerLink
