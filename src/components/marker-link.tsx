import {
  useRef,
  type AnchorHTMLAttributes,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from 'react'
import { playHoverSound } from '../helpers/hover-sound'
import { useMarkerHighlight } from '../helpers/use-marker-highlight'

type MarkerLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  children: ReactNode
}

const MarkerLink = ({
  children,
  className,
  onFocus,
  onBlur,
  onPointerDown,
  onPointerEnter,
  onPointerLeave,
  ...props
}: MarkerLinkProps) => {
  const ref = useRef<HTMLAnchorElement>(null)
  const { showActive, showResting } = useMarkerHighlight(ref)

  const handleFocus = (event: FocusEvent<HTMLAnchorElement>) => {
    showActive()
    onFocus?.(event)
  }

  const handleBlur = (event: FocusEvent<HTMLAnchorElement>) => {
    showResting(ref.current)
    onBlur?.(event)
  }

  const handlePointerDown = (event: PointerEvent<HTMLAnchorElement>) => {
    // Touch plays on press, not pointerenter. Enter is the hover path, and
    // doing the chirp there holds the click back. This returns immediately.
    if (event.pointerType === 'touch' || event.pointerType === 'pen') {
      playHoverSound(true)
    }
    onPointerDown?.(event)
  }

  const handlePointerEnter = (event: PointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') {
      playHoverSound()
    }
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      showActive()
    }
    onPointerEnter?.(event)
  }

  const handlePointerLeave = (event: PointerEvent<HTMLAnchorElement>) => {
    showResting(ref.current)
    onPointerLeave?.(event)
  }

  return (
    <a
      {...props}
      ref={ref}
      className={['marker-link', className].filter(Boolean).join(' ')}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onPointerDown={handlePointerDown}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      {children}
    </a>
  )
}

export default MarkerLink
