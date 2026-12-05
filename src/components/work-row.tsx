import {
  useEffect,
  useRef,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type FocusEvent,
  type PointerEvent,
  type RefObject,
} from 'react'
import { playHoverSound } from '../helpers/hover-sound'
import { useMarkerHighlight } from '../helpers/use-marker-highlight'

type WorkRowFields = {
  years: string
  name: string
  focus: string
  logoSrc?: string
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
  logoSrc,
  nameRef,
}: WorkRowFields & {
  nameRef: RefObject<HTMLSpanElement | null>
}) {
  return (
    <>
      <span className="col-year">{years}</span>
      <Slash />
      <span className="col-work">
        <span className="col-name" ref={nameRef}>
          {name}
        </span>
        {logoSrc ? (
          <span className="col-logo" aria-hidden="true">
            <img src={logoSrc} alt="" width={32} height={32} decoding="async" />
          </span>
        ) : null}
      </span>
      <span className="col-focus">{focus}</span>
    </>
  )
}

function useWorkRowMarker(suppress?: boolean) {
  const rowRef = useRef<HTMLElement>(null)
  const nameRef = useRef<HTMLSpanElement>(null)
  const { showActive, showResting } = useMarkerHighlight(nameRef, rowRef)

  useEffect(() => {
    if (suppress) showResting()
  }, [suppress, showResting])

  const finePointer = () =>
    window.matchMedia('(hover: hover) and (pointer: fine)').matches

  return {
    rowRef,
    nameRef,
    handlePointerEnter: (
      event: PointerEvent<HTMLElement>,
      onPointerEnter?: (event: PointerEvent<HTMLElement>) => void
    ) => {
      playHoverSound()
      if (!suppress && finePointer()) showActive()
      onPointerEnter?.(event)
    },
    handlePointerLeave: (
      event: PointerEvent<HTMLElement>,
      onPointerLeave?: (event: PointerEvent<HTMLElement>) => void
    ) => {
      showResting(rowRef.current)
      onPointerLeave?.(event)
    },
    handleFocus: (
      event: FocusEvent<HTMLElement>,
      onFocus?: (event: FocusEvent<HTMLElement>) => void
    ) => {
      if (!suppress) showActive()
      onFocus?.(event)
    },
    handleBlur: (
      event: FocusEvent<HTMLElement>,
      onBlur?: (event: FocusEvent<HTMLElement>) => void
    ) => {
      showResting(rowRef.current)
      onBlur?.(event)
    },
  }
}

type WorkRowButtonProps = WorkRowFields &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'className'> & {
    expanded?: boolean
  }

export function WorkRowButton({
  years,
  name,
  focus,
  logoSrc,
  expanded = false,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  ...props
}: WorkRowButtonProps) {
  const marker = useWorkRowMarker(expanded)

  return (
    <button
      {...props}
      ref={marker.rowRef as RefObject<HTMLButtonElement>}
      type="button"
      className="work-row"
      aria-expanded={expanded}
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
        logoSrc={logoSrc}
        nameRef={marker.nameRef}
      />
    </button>
  )
}

type WorkRowLinkProps = WorkRowFields &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className'>

export function WorkRowLink({
  years,
  name,
  focus,
  logoSrc,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  ...props
}: WorkRowLinkProps) {
  const marker = useWorkRowMarker(false)

  return (
    <a
      {...props}
      ref={marker.rowRef as RefObject<HTMLAnchorElement>}
      className="work-row"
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
        logoSrc={logoSrc}
        nameRef={marker.nameRef}
      />
    </a>
  )
}
