import {
  useRef,
  type ButtonHTMLAttributes,
  type ReactNode,
  type RefObject,
} from 'react'
import { playHoverSound } from '../helpers/hover-sound'
import { useMarkerHighlight } from '../helpers/use-marker-highlight'

type MarkerButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode
  ref?: RefObject<HTMLButtonElement | null>
}

const MarkerButton = ({
  children,
  className,
  ref: outerRef,
  ...props
}: MarkerButtonProps) => {
  const ref = useRef<HTMLButtonElement>(null)
  const { showActive, showResting } = useMarkerHighlight(ref)

  return (
    <button
      type="button"
      {...props}
      ref={(node) => {
        ref.current = node
        if (outerRef) outerRef.current = node
      }}
      className={['marker-link', 'marker-button', className]
        .filter(Boolean)
        .join(' ')}
      onFocus={() => showActive()}
      onBlur={() => showResting(ref.current)}
      onPointerDown={(event) => {
        if (event.pointerType === 'touch' || event.pointerType === 'pen') {
          playHoverSound(true)
        }
      }}
      onPointerEnter={(event) => {
        if (event.pointerType !== 'touch' && event.pointerType !== 'pen') {
          playHoverSound()
        }
        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
          showActive()
        }
      }}
      onPointerLeave={() => showResting(ref.current)}
    >
      {children}
    </button>
  )
}

export default MarkerButton
