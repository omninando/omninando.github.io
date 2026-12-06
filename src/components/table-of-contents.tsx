import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import MarkerLink from './marker-link'

/**
 * Section outline adapted from Legora's design-system TableOfContents.
 * A rail of dashes lengthens toward the pointer or the focused heading.
 * The tooltip shows only that heading. Narrow screens keep the full list.
 * One tab stop lands on the current section; Arrow keys, Home, and End move.
 */
export type TocItem = {
  id: string
  label: string
  level: number
}

type TocNode = TocItem & { children: TocNode[] }

type TableOfContentsProps = {
  items: readonly TocItem[]
  activeId?: string
  onSelect: (id: string, focusHeading: boolean) => void
}

function headingTree(items: readonly TocItem[]) {
  const roots: TocNode[] = []
  const stack: TocNode[] = []
  for (const item of items) {
    const node: TocNode = { ...item, children: [] }
    while (stack.length > 0 && stack[stack.length - 1].level >= node.level) {
      stack.pop()
    }
    const parent = stack[stack.length - 1]
    if (parent) parent.children.push(node)
    else roots.push(node)
    stack.push(node)
  }
  return roots
}

function dashWidth(distance: number | null) {
  if (distance === 0) return '1.5rem'
  if (distance === 1) return '1rem'
  if (distance === 2) return '0.75rem'
  return '0.5rem'
}

function scrollChildIntoView(container: HTMLElement, child: HTMLElement) {
  const containerRect = container.getBoundingClientRect()
  const childRect = child.getBoundingClientRect()
  if (childRect.top < containerRect.top) {
    container.scrollTop -= containerRect.top - childRect.top
    return
  }
  if (childRect.bottom > containerRect.bottom) {
    container.scrollTop += childRect.bottom - containerRect.bottom
  }
}

function TocLinks({
  nodes,
  activeId,
  indicatedId,
  tabStopId,
  onClick,
  onKeyDown,
  onPointerEnter,
  onFocus,
}: {
  nodes: readonly TocNode[]
  activeId?: string
  indicatedId?: string
  tabStopId?: string
  onClick: (event: MouseEvent<HTMLAnchorElement>, id: string) => void
  onKeyDown: (event: KeyboardEvent<HTMLElement>, id: string) => void
  onPointerEnter: (id: string) => void
  onFocus: (id: string) => void
}) {
  if (nodes.length === 0) return null
  return (
    <ol>
      {nodes.map((node) => (
        <li key={node.id}>
          <MarkerLink
            href={`#${node.id}`}
            className={[
              'toc-link',
              node.id === activeId ? 'is-current' : '',
              node.id === indicatedId ? 'is-indicated' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            tabIndex={node.id === tabStopId ? 0 : -1}
            aria-current={node.id === activeId ? 'location' : undefined}
            onClick={(event) => onClick(event, node.id)}
            onKeyDown={(event) => onKeyDown(event, node.id)}
            onPointerEnter={() => onPointerEnter(node.id)}
            onFocus={() => onFocus(node.id)}
          >
            {node.label}
          </MarkerLink>
          <TocLinks
            nodes={node.children}
            activeId={activeId}
            indicatedId={indicatedId}
            tabStopId={tabStopId}
            onClick={onClick}
            onKeyDown={onKeyDown}
            onPointerEnter={onPointerEnter}
            onFocus={onFocus}
          />
        </li>
      ))}
    </ol>
  )
}

export function TableOfContents({
  items,
  activeId,
  onSelect,
}: TableOfContentsProps) {
  const navRef = useRef<HTMLElement>(null)
  const railRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  const scrubRef = useRef<{ pointerId: number; id: string } | null>(null)
  const fromKeyboard = useRef(false)
  const [focusedId, setFocusedId] = useState<string | undefined>()
  const [hoveredId, setHoveredId] = useState<string | undefined>()
  const indicatedId = hoveredId ?? focusedId
  const pointerIndex =
    indicatedId == null
      ? -1
      : items.findIndex((item) => item.id === indicatedId)
  const tabStopId =
    focusedId && items.some((item) => item.id === focusedId)
      ? focusedId
      : activeId && items.some((item) => item.id === activeId)
        ? activeId
        : items[0]?.id

  function linkFor(id: string) {
    const links =
      panelRef.current?.querySelectorAll<HTMLAnchorElement>('a[href]')
    if (!links) return null
    return (
      [...links].find((link) => link.getAttribute('href') === `#${id}`) ?? null
    )
  }

  function focusControl(id: string) {
    const rail = railRef.current
    const railVisible =
      rail != null && getComputedStyle(rail).display !== 'none'
    if (railVisible) {
      rail
        .querySelector<HTMLElement>(`[data-toc-id="${CSS.escape(id)}"]`)
        ?.focus({ preventScroll: true })
      return
    }
    linkFor(id)?.focus({ preventScroll: true })
  }

  function moveFocus(id: string, delta: 1 | -1 | 'start' | 'end') {
    if (items.length === 0) return
    let nextId: string | undefined
    if (delta === 'start') nextId = items[0]?.id
    else if (delta === 'end') nextId = items[items.length - 1]?.id
    else {
      const index = items.findIndex((item) => item.id === id)
      if (index < 0) return
      nextId = items[(index + delta + items.length) % items.length]?.id
    }
    if (!nextId) return
    fromKeyboard.current = true
    setFocusedId(nextId)
    focusControl(nextId)
  }

  useEffect(() => {
    const end = (event: PointerEvent) => {
      const scrub = scrubRef.current
      if (!scrub || scrub.pointerId !== event.pointerId) return
      scrubRef.current = null
      if (event.type === 'pointercancel') return
      const target = event.target
      if (target instanceof Element && target.closest('.toc-panel')) return
      onSelect(scrub.id, false)
    }
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    return () => {
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
    }
  }, [onSelect])

  useEffect(() => {
    const rail = railRef.current
    const id = focusedId ?? activeId
    if (!rail || !id) return
    const dash = rail.querySelector<HTMLElement>(
      `[data-toc-id="${CSS.escape(id)}"]`
    )
    if (dash) scrollChildIntoView(rail, dash)
  }, [activeId, focusedId, items])

  useEffect(() => {
    const panel = panelRef.current
    if (!panel || !focusedId) return
    if (getComputedStyle(panel).display === 'none') return
    const link = linkFor(focusedId)
    if (link) scrollChildIntoView(panel, link)
  }, [focusedId, items])

  useLayoutEffect(() => {
    const nav = navRef.current
    const rail = railRef.current
    const tip = tipRef.current
    if (!nav || !rail || !tip || !indicatedId) return

    const measure = () => {
      const dash = rail.querySelector<HTMLElement>(
        `[data-toc-id="${CSS.escape(indicatedId)}"]`
      )
      if (!dash) return
      scrollChildIntoView(rail, dash)
      const navRect = nav.getBoundingClientRect()
      const dashRect = dash.getBoundingClientRect()
      const next = dashRect.top + dashRect.height / 2 - navRect.top
      tip.style.top = `${next}px`
    }

    measure()
    rail.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      rail.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
    }
  }, [indicatedId, items])

  function onDashPointerDown(
    event: ReactPointerEvent<HTMLButtonElement>,
    id: string
  ) {
    if (event.button !== 0) return
    fromKeyboard.current = false
    event.preventDefault()
    const node = event.currentTarget
    if (node.hasPointerCapture(event.pointerId)) {
      node.releasePointerCapture(event.pointerId)
    }
    scrubRef.current = { pointerId: event.pointerId, id }
    setHoveredId(id)
  }

  function onDashPointerEnter(
    event: ReactPointerEvent<HTMLButtonElement>,
    id: string
  ) {
    setHoveredId(id)
    if (scrubRef.current?.pointerId === event.pointerId) {
      scrubRef.current = { pointerId: event.pointerId, id }
    }
  }

  function onLinkClick(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }
    event.preventDefault()
    onSelect(id, event.detail === 0)
  }

  function onItemKeyDown(event: KeyboardEvent<HTMLElement>, id: string) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      moveFocus(id, 1)
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      moveFocus(id, -1)
      return
    }
    if (event.key === 'Home') {
      event.preventDefault()
      moveFocus(id, 'start')
      return
    }
    if (event.key === 'End') {
      event.preventDefault()
      moveFocus(id, 'end')
      return
    }
    if (event.key === ' ') {
      event.preventDefault()
      onSelect(id, true)
    }
  }

  function onNavBlur(event: FocusEvent<HTMLElement>) {
    const next = event.relatedTarget
    if (next instanceof Node && event.currentTarget.contains(next)) return
    setFocusedId(undefined)
  }

  function onNavPointerLeave(event: ReactPointerEvent<HTMLElement>) {
    const next = event.relatedTarget
    if (next instanceof Node && event.currentTarget.contains(next)) return
    setHoveredId(undefined)
  }

  if (items.length < 2) return null

  const tipItem = items.find((item) => item.id === indicatedId)

  return (
    <nav
      className="toc"
      aria-label="On this page"
      ref={navRef}
      onBlur={onNavBlur}
      onPointerLeave={onNavPointerLeave}
    >
      <div
        className={hoveredId ? 'toc-rail is-tracking' : 'toc-rail'}
        ref={railRef}
      >
        {items.map((item, index) => {
          const distance =
            pointerIndex < 0 ? null : Math.abs(index - pointerIndex)
          const emphasized = distance === 0 || item.id === activeId
          return (
            <button
              key={item.id}
              type="button"
              data-toc-id={item.id}
              className={emphasized ? 'toc-dash is-hot' : 'toc-dash'}
              style={
                {
                  '--toc-dash-width': dashWidth(distance),
                } as CSSProperties
              }
              tabIndex={item.id === tabStopId ? 0 : -1}
              aria-current={item.id === activeId ? 'location' : undefined}
              aria-label={item.label}
              onPointerDown={(event) => onDashPointerDown(event, item.id)}
              onPointerEnter={(event) => onDashPointerEnter(event, item.id)}
              onFocus={(event) => {
                if (
                  !fromKeyboard.current &&
                  !event.currentTarget.matches(':focus-visible')
                ) {
                  return
                }
                setFocusedId(item.id)
              }}
              onKeyDown={(event) => onItemKeyDown(event, item.id)}
              onClick={(event) => {
                if (event.detail !== 0) return
                onSelect(item.id, true)
              }}
            >
              <span className="toc-dash-mark" aria-hidden="true" />
            </button>
          )
        })}
      </div>
      <div
        className={tipItem ? 'toc-tip is-open' : 'toc-tip'}
        ref={tipRef}
        aria-hidden="true"
      >
        {tipItem ? (
          <MarkerLink
            href={`#${tipItem.id}`}
            className="toc-link"
            tabIndex={-1}
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => onLinkClick(event, tipItem.id)}
          >
            {tipItem.label}
          </MarkerLink>
        ) : null}
      </div>
      <div className="toc-panel" ref={panelRef}>
        <p className="toc-kicker" aria-hidden="true">
          On this page
        </p>
        <TocLinks
          nodes={headingTree(items)}
          activeId={activeId}
          indicatedId={indicatedId}
          tabStopId={tabStopId}
          onClick={onLinkClick}
          onKeyDown={onItemKeyDown}
          onPointerEnter={setHoveredId}
          onFocus={setFocusedId}
        />
      </div>
    </nav>
  )
}
