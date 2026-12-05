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

    const paint = () => {
      if (!mark) return
      const focused = node.matches(':focus-visible')
      mark.update(focused ? linkFocusOptions() : linkMarkOptions())
      mark.show()
    }

    const start = async () => {
      if (document.fonts?.ready) {
        await document.fonts.ready
      }
      await waitForEntrance(node)
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      })
      if (cancelled || !ref.current) return

      mark = highlight(ref.current, linkMarkOptions())
      mark.show()
      markRef.current = mark

      observer = new MutationObserver(paint)
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme'],
      })
      media = window.matchMedia('(prefers-color-scheme: dark)')
      media.addEventListener('change', paint)
    }

    void start()

    return () => {
      cancelled = true
      observer?.disconnect()
      media?.removeEventListener('change', paint)
      mark?.remove()
      markRef.current = null
    }
  }, [])

  const handleFocus = (event: FocusEvent<HTMLAnchorElement>) => {
    markRef.current?.update(linkFocusOptions())
    markRef.current?.show()
    onFocus?.(event)
  }

  const handleBlur = (event: FocusEvent<HTMLAnchorElement>) => {
    markRef.current?.update(linkMarkOptions())
    markRef.current?.show()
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
