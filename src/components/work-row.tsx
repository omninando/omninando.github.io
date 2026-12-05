import {
  useRef,
  type FocusEventHandler,
  type HTMLAttributes,
  type PointerEventHandler,
  type RefObject,
} from 'react'
import { playHoverSound } from '../helpers/hover-sound'
import { useMarkerHighlight } from '../helpers/use-marker-highlight'

type WorkRowFields = {
  years: string
  name: string
  focus: string
}

const Slash = () => (
  <svg
    className="slash"
    width="16"
    height="16"
    viewBox="0 0 20 20"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M12.5 5.67 7.5 14.33"
      stroke="var(--separator)"
      strokeWidth="var(--hairline)"
      vectorEffect="non-scaling-stroke"
      strokeLinecap="round"
    />
  </svg>
)

function WorkRowLabel({
  years,
  name,
  focus,
  nameRef,
}: WorkRowFields & {
  nameRef: RefObject<HTMLSpanElement | null>
}) {
  return (
    <>
      <span className="col-year">{years}</span>
      <Slash />
      <span className="col-name" ref={nameRef}>
        {name}
      </span>
      <span className="col-focus">{focus}</span>
    </>
  )
}

function useWorkRowMarker() {
  const rowRef = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLSpanElement>(null)
  const { showActive, showResting } = useMarkerHighlight(nameRef, rowRef)

  const finePointer = () =>
    window.matchMedia('(hover: hover) and (pointer: fine)').matches

  return {
    rowRef,
    nameRef,
    handlePointerEnter: (
      event: Parameters<PointerEventHandler<HTMLDivElement>>[0],
      onPointerEnter?: PointerEventHandler<HTMLDivElement>
    ) => {
      playHoverSound()
      if (finePointer()) showActive()
      onPointerEnter?.(event)
    },
    handlePointerLeave: (
      event: Parameters<PointerEventHandler<HTMLDivElement>>[0],
      onPointerLeave?: PointerEventHandler<HTMLDivElement>
    ) => {
      showResting(rowRef.current)
      onPointerLeave?.(event)
    },
    handleFocus: (
      event: Parameters<FocusEventHandler<HTMLDivElement>>[0],
      onFocus?: FocusEventHandler<HTMLDivElement>
    ) => {
      showActive()
      onFocus?.(event)
    },
    handleBlur: (
      event: Parameters<FocusEventHandler<HTMLDivElement>>[0],
      onBlur?: FocusEventHandler<HTMLDivElement>
    ) => {
      showResting(rowRef.current)
      onBlur?.(event)
    },
  }
}

type WorkRowProps = WorkRowFields &
  Omit<HTMLAttributes<HTMLDivElement>, 'className'>

export function WorkRow({
  years,
  name,
  focus,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  ...props
}: WorkRowProps) {
  const marker = useWorkRowMarker()

  return (
    <div
      {...props}
      ref={marker.rowRef}
      className="work-row"
      tabIndex={0}
      onPointerEnter={(event) =>
        marker.handlePointerEnter(event, onPointerEnter)
      }
      onPointerLeave={(event) =>
        marker.handlePointerLeave(event, onPointerLeave)
      }
      onFocus={(event) => marker.handleFocus(event, onFocus)}
      onBlur={(event) => marker.handleBlur(event, onBlur)}
    >
      <WorkRowLabel
        years={years}
        name={name}
        focus={focus}
        nameRef={marker.nameRef}
      />
    </div>
  )
}
