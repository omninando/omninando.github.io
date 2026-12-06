import {
  useEffect,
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
 * The heading list uses this site's type, theme, and marker links.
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
  onKeyDown: (event: KeyboardEvent<HTMLAnchorElement>, id: string) => void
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
  const railRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const scrubRef = useRef<{ pointerId: number; id: string } | null>(null)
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
    setFocusedId(nextId)
    linkFor(nextId)?.focus({ preventScroll: true })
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
    const link = linkFor(focusedId)
    if (link) scrollChildIntoView(panel, link)
  }, [focusedId, items])

  function onDashPointerDown(
    event: ReactPointerEvent<HTMLDivElement>,
    id: string
  ) {
    if (event.button !== 0) return
    event.preventDefault()
    const node = event.currentTarget
    if (node.hasPointerCapture(event.pointerId)) {
      node.releasePointerCapture(event.pointerId)
    }
    scrubRef.current = { pointerId: event.pointerId, id }
    setHoveredId(id)
  }

  function onDashPointerEnter(
    event: ReactPointerEvent<HTMLDivElement>,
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

  function onLinkKeyDown(event: KeyboardEvent<HTMLAnchorElement>, id: string) {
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

  return (
    <nav
      className="toc"
      aria-label="On this page"
      onBlur={onNavBlur}
      onPointerLeave={onNavPointerLeave}
    >
      <div className="toc-rail" aria-hidden="true" ref={railRef}>
        {items.map((item, index) => {
          const distance =
            pointerIndex < 0 ? null : Math.abs(index - pointerIndex)
          const emphasized = distance === 0 || item.id === activeId
          return (
            <div
              key={item.id}
              data-toc-id={item.id}
              className={emphasized ? 'toc-dash is-hot' : 'toc-dash'}
              style={
                {
                  '--toc-dash-width': dashWidth(distance),
                } as CSSProperties
              }
              onPointerDown={(event) => onDashPointerDown(event, item.id)}
              onPointerEnter={(event) => onDashPointerEnter(event, item.id)}
            >
              <span className="toc-dash-mark" />
            </div>
          )
        })}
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
          onKeyDown={onLinkKeyDown}
          onPointerEnter={setHoveredId}
          onFocus={setFocusedId}
        />
      </div>
    </nav>
  )
}
