import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { TableOfContents, type TocItem } from './table-of-contents'

const HEADING = '.writing-body :is(h2, h3, h4, h5, h6)'

function slugify(label: string) {
  const slug = label
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'section'
}

function assignId(node: HTMLElement, label: string, used: Set<string>) {
  if (node.id && !used.has(node.id)) {
    used.add(node.id)
    node.tabIndex = -1
    return node.id
  }

  const base = slugify(label)
  let id = base
  let n = 2
  while (
    used.has(id) ||
    (document.getElementById(id) != null &&
      document.getElementById(id) !== node)
  ) {
    id = `${base}-${n}`
    n += 1
  }
  node.id = id
  node.tabIndex = -1
  used.add(id)
  return id
}

function collectHeadings(article: HTMLElement) {
  const used = new Set<string>()
  const items: TocItem[] = []
  article.querySelectorAll<HTMLElement>(HEADING).forEach((node) => {
    const label = node.textContent?.replace(/\s+/g, ' ').trim() ?? ''
    if (!label) return
    items.push({
      id: assignId(node, label, used),
      label,
      level: Number(node.tagName.slice(1)),
    })
  })
  return items
}

function sameItems(current: readonly TocItem[], next: readonly TocItem[]) {
  return (
    current.length === next.length &&
    current.every((item, index) => {
      const other = next[index]
      return (
        other != null &&
        item.id === other.id &&
        item.label === other.label &&
        item.level === other.level
      )
    })
  )
}

function headingAtReadingLine(items: readonly TocItem[]) {
  const atBottom =
    window.scrollY > 8 &&
    window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - 2
  // Near the top while reading. At the end of the page a heading can sit
  // lower because the document cannot scroll any further, so the line drops.
  const line = atBottom ? window.innerHeight / 3 : 96
  let current = items[0]?.id
  for (const item of items) {
    const node = document.getElementById(item.id)
    if (!node) continue
    if (node.getBoundingClientRect().top <= line) current = item.id
    else break
  }
  return current
}

export function ArticleToc({ slug }: { slug: string }) {
  const anchorRef = useRef<HTMLDivElement>(null)
  const [items, setItems] = useState<TocItem[]>([])
  const [activeId, setActiveId] = useState<string | undefined>()
  const suspendUntil = useRef(0)

  useLayoutEffect(() => {
    // The anchor is this component's own node. A parent ref is still unset
    // when this effect runs, because React attaches it afterwards.
    const article = anchorRef.current?.closest('article')
    if (!(article instanceof HTMLElement)) return
    const next = collectHeadings(article)
    // Headings belong to the article body, so the outline is read from the DOM.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- DOM measurement
    setItems((current) => (sameItems(current, next) ? current : next))

    const hash = decodeURIComponent(window.location.hash.replace(/^#/, ''))
    if (!hash || !next.some((item) => item.id === hash)) return
    const target = document.getElementById(hash)
    if (!(target instanceof HTMLElement)) return
    suspendUntil.current = performance.now() + 80
    target.scrollIntoView()
  }, [slug])

  useEffect(() => {
    if (items.length < 2) return
    let frame = 0
    const update = () => {
      frame = 0
      if (performance.now() < suspendUntil.current) return
      const next = headingAtReadingLine(items)
      if (!next) return
      setActiveId((current) => (current === next ? current : next))
    }
    const onScroll = () => {
      if (frame !== 0) return
      frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame !== 0) cancelAnimationFrame(frame)
    }
  }, [items])

  const onSelect = useCallback((id: string, focusHeading: boolean) => {
    const node = document.getElementById(id)
    if (!(node instanceof HTMLElement)) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    suspendUntil.current = performance.now() + (reduce ? 80 : 800)
    setActiveId(id)
    node.scrollIntoView({
      behavior: reduce ? 'auto' : 'smooth',
      block: 'start',
    })
    if (focusHeading) node.focus({ preventScroll: true })
    const url = new URL(window.location.href)
    url.hash = id
    history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
  }, [])

  return (
    <>
      <div ref={anchorRef} hidden />
      {items.length < 2 ? null : (
        <TableOfContents
          items={items}
          activeId={activeId ?? items[0]?.id}
          onSelect={onSelect}
        />
      )}
    </>
  )
}
