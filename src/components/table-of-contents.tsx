import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import MarkerLink from './marker-link'

/**
 * Section outline adapted from Legora's design-system TableOfContents.
 * Dashes stay short until the pointer comes within 32px, then lengthen
 * toward it with no width tween. Leaving eases them back. The tooltip
 * shows only the heading under the pointer or keyboard focus, and scales
 * in beside that dash. Narrow screens keep the full list.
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

const DASH_REST_PX = 6
const DASH_WIDTHS_PX = [16, 12, 8, DASH_REST_PX] as const
const APPROACH_PX = 32
const LIST_CLOSE_MS = 100
const POINTER_WIDTH = '--toc-pointer-width'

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

function dashWidth(distance: number, reach = 1) {
  const step = Math.floor(distance)
  const from = DASH_WIDTHS_PX[step] ?? DASH_REST_PX
  const to = DASH_WIDTHS_PX[step + 1] ?? DASH_REST_PX
  const width =
    DASH_REST_PX +
    (from + (to - from) * (distance - step) - DASH_REST_PX) * reach
  return `${Number(width.toFixed(2))}px`
}

function railPositionAt(centres: readonly number[], clientY: number) {
  const first = centres[0]
  if (first == null) return undefined
  if (clientY <= first) return 0
  for (let index = 1; index < centres.length; index += 1) {
    const previous = centres[index - 1] ?? first
    const next = centres[index] ?? previous
    if (clientY > next) continue
    const span = next - previous
    if (span <= 0) return undefined
    return index - 1 + (clientY - previous) / span
  }
  return centres.length - 1
}

function dashRows(rail: HTMLElement) {
  return [...rail.querySelectorAll<HTMLElement>('[data-toc-id]')]
}

function trackPointer(rail: HTMLElement, clientY: number, reach = 1) {
  const rows = dashRows(rail)
  const position = railPositionAt(
    rows.map((row) => {
      const rect = row.getBoundingClientRect()
      return rect.top + rect.height / 2
    }),
    clientY
  )
  const nav = rail.closest('.toc')
  if (!(nav instanceof HTMLElement) || position == null) return
  nav.setAttribute('data-toc-tracking', '')
  rows.forEach((row, index) => {
    row
      .querySelector<HTMLElement>('.toc-dash-mark')
      ?.style.setProperty(
        POINTER_WIDTH,
        dashWidth(Math.abs(index - position), reach)
      )
  })
}

function stopTracking(rail: HTMLElement) {
  const nav = rail.closest('.toc')
  if (!(nav instanceof HTMLElement)) return
  nav.removeAttribute('data-toc-tracking')
  rail.querySelectorAll<HTMLElement>('.toc-dash-mark').forEach((mark) => {
    mark.style.removeProperty(POINTER_WIDTH)
  })
}

function gapOutside(rail: HTMLElement, clientX: number, clientY: number) {
  const rect = rail.getBoundingClientRect()
  return Math.max(
    rect.left - clientX,
    clientX - rect.right,
    rect.top - clientY,
    clientY - rect.bottom,
    0
  )
}

function dashIdAt(rail: HTMLElement, clientY: number) {
  for (const row of dashRows(rail)) {
    const rect = row.getBoundingClientRect()
    if (clientY >= rect.top && clientY < rect.bottom) return row.dataset.tocId
  }
  return undefined
}

function placeAnchor(
  nav: HTMLElement,
  rail: HTMLElement,
  panel: HTMLElement,
  id: string
) {
  const dash = rail.querySelector<HTMLElement>(
    `[data-toc-id="${CSS.escape(id)}"]`
  )
  if (!dash) return
  const navRect = nav.getBoundingClientRect()
  const dashRect = dash.getBoundingClientRect()
  const center = dashRect.top + dashRect.height / 2 - navRect.top
  const half = panel.offsetHeight / 2
  const min = 8 - navRect.top + half
  const max = window.innerHeight - 8 - navRect.top - half
  const top = Math.min(Math.max(center, min), Math.max(min, max))
  nav.style.setProperty('--toc-anchor', `${top}px`)
}

function overPanel(target: EventTarget | null) {
  return target instanceof Element && target.closest('.toc-panel') != null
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
  shownId,
  tabStopId,
  onClick,
  onKeyDown,
  onPointerEnter,
  onFocus,
}: {
  nodes: readonly TocNode[]
  activeId?: string
  indicatedId?: string
  shownId?: string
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
              node.id === shownId ? 'is-shown' : '',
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
            shownId={shownId}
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
  const scrubRef = useRef<{ pointerId: number; id: string } | null>(null)
  const closeTimer = useRef(0)
  const [focusedId, setFocusedId] = useState<string | undefined>()
  const [railHoverId, setRailHoverId] = useState<string | undefined>()
  const [linkHoverId, setLinkHoverId] = useState<string | undefined>()
  const [listOpen, setListOpen] = useState(false)
  // The tooltip keeps its last heading while it fades out, so it never
  // closes as an empty box.
  const [heldId, setHeldId] = useState<string | undefined>()
  const indicatedId = linkHoverId ?? railHoverId ?? focusedId
  const shownId = indicatedId ?? heldId
  const anchorId = railHoverId ?? focusedId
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

  function openList() {
    window.clearTimeout(closeTimer.current)
    setListOpen(true)
  }

  // Narrow screens list every heading, so only the wide tooltip holds one.
  function holdShown() {
    const rail = railRef.current
    if (!rail || !indicatedId) return
    if (getComputedStyle(rail).display === 'none') return
    setHeldId(indicatedId)
  }

  function scheduleClose() {
    window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => {
      setListOpen(false)
    }, LIST_CLOSE_MS)
  }

  function anchorList(id: string) {
    const nav = navRef.current
    const rail = railRef.current
    const panel = panelRef.current
    if (!nav || !rail || !panel) return
    placeAnchor(nav, rail, panel, id)
  }

  useEffect(() => {
    const end = (event: PointerEvent) => {
      const scrub = scrubRef.current
      if (!scrub || scrub.pointerId !== event.pointerId) return
      scrubRef.current = null
      if (event.type === 'pointercancel') return
      if (overPanel(event.target)) return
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
    const owner = rail?.ownerDocument.defaultView
    if (!rail || !owner) return
    const railEl = rail
    const view = owner

    let frame = 0
    let approaching = false
    let pointerX = 0
    let pointerY = 0
    let pointerTarget: EventTarget | null = null

    function follow() {
      frame = 0
      if (overPanel(pointerTarget)) return
      const gap = gapOutside(railEl, pointerX, pointerY)
      if (gap === 0) {
        approaching = false
        return
      }
      if (railEl.getBoundingClientRect().width === 0 || gap >= APPROACH_PX) {
        if (approaching) stopTracking(railEl)
        approaching = false
        return
      }
      trackPointer(railEl, pointerY, 1 - gap / APPROACH_PX)
      approaching = true
    }

    function onWindowPointerMove(event: PointerEvent) {
      if (event.pointerType === 'touch') return
      pointerX = event.clientX
      pointerY = event.clientY
      pointerTarget = event.target
      if (frame === 0) frame = view.requestAnimationFrame(follow)
    }

    view.addEventListener('pointermove', onWindowPointerMove, {
      passive: true,
    })
    return () => {
      view.removeEventListener('pointermove', onWindowPointerMove)
      view.cancelAnimationFrame(frame)
      window.clearTimeout(closeTimer.current)
    }
  }, [items])

  useEffect(() => {
    const rail = railRef.current
    const id = focusedId ?? activeId
    if (!rail || !id) return
    const dash = rail.querySelector<HTMLElement>(
      `[data-toc-id="${CSS.escape(id)}"]`
    )
    if (dash) scrollChildIntoView(rail, dash)
  }, [activeId, focusedId, items])

  useLayoutEffect(() => {
    if (!anchorId) return
    anchorList(anchorId)
  }, [anchorId, items, listOpen])

  useEffect(() => {
    const rail = railRef.current
    if (!rail || !anchorId) return
    const place = () => anchorList(anchorId)
    rail.addEventListener('scroll', place, { passive: true })
    window.addEventListener('resize', place)
    return () => {
      rail.removeEventListener('scroll', place)
      window.removeEventListener('resize', place)
    }
  }, [anchorId, items, listOpen])

  useEffect(() => {
    const panel = panelRef.current
    const rail = railRef.current
    if (!panel || !focusedId) return
    // Wide screens show one heading, so the panel is not a scrolling list.
    if (rail && getComputedStyle(rail).display !== 'none') return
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
    setRailHoverId(id)
    setLinkHoverId(undefined)
    openList()
    anchorList(id)
    const rail = railRef.current
    if (rail) trackPointer(rail, event.clientY, 1)
  }

  function onDashPointerEnter(
    event: ReactPointerEvent<HTMLDivElement>,
    id: string
  ) {
    setRailHoverId(id)
    setLinkHoverId(undefined)
    openList()
    anchorList(id)
    if (scrubRef.current?.pointerId === event.pointerId) {
      scrubRef.current = { pointerId: event.pointerId, id }
    }
  }

  function onRailPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    trackPointer(event.currentTarget, event.clientY, 1)
    const id = dashIdAt(event.currentTarget, event.clientY)
    if (!id) return
    setRailHoverId((current) => (current === id ? current : id))
    setLinkHoverId((current) => (current == null ? current : undefined))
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
    // A pointer click focuses the link, which would keep the list open after
    // the pointer leaves. Keyboard activation moves focus to the heading.
    if (event.detail !== 0) event.currentTarget.blur()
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
    holdShown()
    setFocusedId(undefined)
  }

  function onNavPointerEnter() {
    setHeldId(undefined)
    openList()
  }

  function onNavPointerLeave(event: ReactPointerEvent<HTMLElement>) {
    const next = event.relatedTarget
    if (next instanceof Node && event.currentTarget.contains(next)) return
    holdShown()
    setRailHoverId(undefined)
    setLinkHoverId(undefined)
    scheduleClose()
    const rail = railRef.current
    if (!rail) return
    if (gapOutside(rail, event.clientX, event.clientY) >= APPROACH_PX) {
      stopTracking(rail)
    }
  }

  if (items.length < 2) return null

  return (
    <nav
      ref={navRef}
      className={listOpen ? 'toc is-open' : 'toc'}
      aria-label="On this page"
      onBlur={onNavBlur}
      onPointerEnter={onNavPointerEnter}
      onPointerLeave={onNavPointerLeave}
    >
      <div
        className="toc-rail"
        aria-hidden="true"
        ref={railRef}
        onPointerMove={onRailPointerMove}
      >
        {items.map((item) => (
          <div
            key={item.id}
            data-toc-id={item.id}
            className={[
              'toc-dash',
              item.id === activeId ? 'is-current' : '',
              item.id === railHoverId ? 'is-pointed' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onPointerDown={(event) => onDashPointerDown(event, item.id)}
            onPointerEnter={(event) => onDashPointerEnter(event, item.id)}
          >
            <span className="toc-dash-mark" />
          </div>
        ))}
      </div>
      <div className="toc-panel" ref={panelRef}>
        <p className="toc-kicker" aria-hidden="true">
          On this page
        </p>
        <TocLinks
          nodes={headingTree(items)}
          activeId={activeId}
          indicatedId={indicatedId}
          shownId={shownId}
          tabStopId={tabStopId}
          onClick={onLinkClick}
          onKeyDown={onLinkKeyDown}
          onPointerEnter={setLinkHoverId}
          onFocus={setFocusedId}
        />
      </div>
    </nav>
  )
}
