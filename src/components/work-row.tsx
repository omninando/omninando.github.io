import {
  useRef,
  type FocusEventHandler,
  type HTMLAttributes,
  type MouseEventHandler,
  type PointerEventHandler,
  type RefObject,
} from 'react'
import { playHoverSound } from '../helpers/hover-sound'
import { useMarkerHighlight } from '../helpers/use-marker-highlight'

type WorkRowFields = {
  company: string
  role: string
  dates: string
}

function WorkRowLabel({
  company,
  role,
  dates,
  nameRef,
}: {
  company: string
  role: string
  dates: string
  nameRef: RefObject<HTMLSpanElement | null>
}) {
  return (
    <div className="stack-line work-row-line">
      <span className="work-row-copy">
        <span className="stack-name" ref={nameRef}>
          {company}
        </span>
        <span className="stack-comma">, </span>
        <span className="stack-note">{role}</span>
      </span>
      <span className="stack-meta">{dates}</span>
    </div>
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
    // Keep Tab focus for the marker highlight; block mouse focus/selection.
    handleMouseDown: (
      event: Parameters<MouseEventHandler<HTMLDivElement>>[0],
      onMouseDown?: MouseEventHandler<HTMLDivElement>
    ) => {
      event.preventDefault()
      onMouseDown?.(event)
    },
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
  company,
  role,
  dates,
  onMouseDown,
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
      onMouseDown={(event) => marker.handleMouseDown(event, onMouseDown)}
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
        company={company}
        role={role}
        dates={dates}
        nameRef={marker.nameRef}
      />
    </div>
  )
}
