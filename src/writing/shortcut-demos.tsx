import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { playHoverSound } from '../helpers/hover-sound'
import { useMarkerHighlight } from '../helpers/use-marker-highlight'
import {
  altGlyph,
  altName,
  commandGlyph,
  commandName,
  cornerGlyph,
  detectPlatform,
  drawerChord,
  watchExampleLayouts,
  layouts,
  layoutOrder,
  letterLayouts,
  letterOrder,
  letterTarget,
  modifierFromKey,
  producedCharacter,
  reportedCharacter,
  SLASH_ROWS,
  speak,
  LETTER_ROWS,
  type KeyDef,
  type Layout,
  type LayoutId,
  type LetterLayoutId,
  type Mods,
  type Platform,
} from './keyboards'

const EMPTY: Mods = { command: false, shift: false, alt: false }

type KeySource = {
  metaKey: boolean
  ctrlKey: boolean
  shiftKey: boolean
  altKey: boolean
} | null

type Readout = {
  text: ReactNode
  eventKey?: string
  eventCode?: string
}

const KEY_CODE =
  /^(Key|Digit|Slash|Intl|Semicolon|Quote|Bracket|Minus|Equal|Comma|Period)/

function useModifiers() {
  const [sticky, setSticky] = useState(EMPTY)
  const [held, setHeld] = useState(EMPTY)

  function toggle(name: keyof Mods) {
    setSticky((current) => ({ ...current, [name]: !current[name] }))
  }

  function clear() {
    setSticky(EMPTY)
    setHeld(EMPTY)
  }

  function hold(key: string, down: boolean) {
    const name = modifierFromKey(key)
    if (!name) return
    setHeld((current) => ({ ...current, [name]: down }))
  }

  function release() {
    setHeld(EMPTY)
  }

  return { sticky, held, toggle, clear, hold, release }
}

function modsFor(sticky: Mods, source: KeySource): Mods {
  if (!source) return sticky
  return {
    command: source.metaKey || source.ctrlKey || sticky.command,
    shift: source.shiftKey || sticky.shift,
    alt: source.altKey || sticky.alt,
  }
}

function eventLine(reported: string, code: string) {
  return `event.key ${speak(reported)}, event.code ${code}.`
}

function Choice({
  name,
  value,
  checked,
  onChange,
  label,
}: {
  name: string
  value: string
  checked: boolean
  onChange: () => void
  label: ReactNode
}) {
  return (
    <label className="shortcut-choice">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
      />
      <span>{label}</span>
    </label>
  )
}

function RadioRow<T extends string>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string
  value: T
  options: { id: T; name: ReactNode }[]
  onChange: (id: T) => void
}) {
  const name = useId()
  const labelId = useId()
  return (
    <div className="shortcut-field" role="radiogroup" aria-labelledby={labelId}>
      <span id={labelId} className="shortcut-legend">
        {legend}
      </span>
      {options.map((option) => (
        <Choice
          key={option.id}
          name={name}
          value={option.id}
          checked={value === option.id}
          onChange={() => onChange(option.id)}
          label={option.name}
        />
      ))}
    </div>
  )
}

function Check({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
}) {
  return (
    <label className="shortcut-choice">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{label}</span>
    </label>
  )
}

function Cap({ children }: { children: ReactNode }) {
  return (
    <span className="shortcut-cap" aria-hidden="true">
      {children}
    </span>
  )
}

function Caps({
  platform,
  shift = false,
  alt = false,
  glyph,
  glyphName,
}: {
  platform: Platform
  shift?: boolean
  alt?: boolean
  glyph: string
  glyphName: string
}) {
  const spoken = [
    commandName(platform),
    alt ? altName(platform) : null,
    shift ? 'Shift' : null,
    glyphName,
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <span className="shortcut-caps" role="img" aria-label={spoken}>
      <Cap>{commandGlyph(platform)}</Cap>
      {alt ? <Cap>{altGlyph(platform)}</Cap> : null}
      {shift ? <Cap>⇧</Cap> : null}
      <Cap>{glyph}</Cap>
    </span>
  )
}

function ModifierBar({
  platform,
  sticky,
  held,
  onToggle,
}: {
  platform: Platform
  sticky: Mods
  held: Mods
  onToggle: (name: keyof Mods) => void
}) {
  const items: { name: keyof Mods; glyph: string; label: string }[] = [
    {
      name: 'command',
      glyph: commandGlyph(platform),
      label: commandName(platform),
    },
    { name: 'shift', glyph: '⇧', label: 'Shift' },
    { name: 'alt', glyph: altGlyph(platform), label: altName(platform) },
  ]
  return (
    <div className="shortcut-mods" role="group" aria-label="Modifiers">
      {items.map((item) => (
        <button
          key={item.name}
          type="button"
          className={
            held[item.name] && !sticky[item.name]
              ? 'shortcut-mod is-held'
              : 'shortcut-mod'
          }
          aria-pressed={sticky[item.name]}
          aria-label={item.label}
          onClick={() => onToggle(item.name)}
        >
          {item.glyph}
        </button>
      ))}
    </div>
  )
}

const DownKeys = createContext<ReadonlySet<string>>(new Set())

function KeyButton({
  code,
  main,
  corner,
  role,
  label,
  onPress,
}: {
  code: string
  main: string
  corner: string
  role?: 'hit' | 'ghost'
  label: string
  onPress: () => void
}) {
  const down = useContext(DownKeys)
  const held = down.has(code)

  return (
    <button
      type="button"
      className={held ? 'shortcut-key is-held' : 'shortcut-key'}
      data-role={role}
      aria-label={label}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        pressDrawnKey(event.currentTarget, code, true)
      }}
      onPointerUp={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId)
        }
        pressDrawnKey(event.currentTarget, code, false)
      }}
      onPointerCancel={(event) =>
        pressDrawnKey(event.currentTarget, code, false)
      }
      onClick={onPress}
    >
      {corner ? (
        <span
          className="shortcut-key-shift"
          data-glyph={corner}
          aria-hidden="true"
        />
      ) : null}
      <span className="shortcut-key-main" aria-hidden="true">
        {main}
      </span>
    </button>
  )
}

function Report({ readout }: { readout: Readout }) {
  const text = readout.text
  const blank =
    !readout.eventKey &&
    (text == null || (typeof text === 'string' && text.trim() === ''))
  if (blank) return null

  return (
    <div className="shortcut-result">
      {readout.eventKey ? (
        <dl className="shortcut-report" aria-hidden="true">
          <dt>event.key</dt>
          <dd>{readout.eventKey}</dd>
          <dt>event.code</dt>
          <dd>{readout.eventCode}</dd>
        </dl>
      ) : null}
      <p className="shortcut-outcome" aria-live="polite" aria-atomic="true">
        {readout.text}
      </p>
    </div>
  )
}

type BoardHandlers = {
  onActivate: (code: string, source: KeySource) => void
  onHold: (key: string, down: boolean) => void
  onDown: (code: string, pressed: boolean) => void
  onRelease: () => void
}

type BoardEntry = {
  el: HTMLElement
  handlers: { current: BoardHandlers }
}

const shortcutBoards = new Set<BoardEntry>()
let shortcutPointer: BoardEntry | null = null
let shortcutOwner: BoardEntry | null = null
let shortcutListening = false

const LEAVE_TO_BROWSER =
  /^(Key[ACDFHLNQRSTVWXZ]|Comma|Digit[1-9]|Tab|Escape|F\d+)$/

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  if (target instanceof HTMLTextAreaElement) return true
  if (target instanceof HTMLSelectElement) return true
  if (target instanceof HTMLInputElement) {
    return target.type !== 'radio' && target.type !== 'checkbox'
  }
  return false
}

function leaveToBrowser(event: KeyboardEvent) {
  if (!(event.metaKey || event.ctrlKey) || event.altKey) return false
  return LEAVE_TO_BROWSER.test(event.code)
}

function boardVisible(el: HTMLElement) {
  const rect = el.getBoundingClientRect()
  const visible =
    Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0)
  if (visible < 24) return -1
  const mid =
    (Math.max(rect.top, 0) + Math.min(rect.bottom, window.innerHeight)) / 2
  return visible * 1000 - Math.abs(mid - window.innerHeight / 2)
}

function pickShortcutBoard() {
  const active = document.activeElement
  if (active instanceof Node) {
    for (const board of shortcutBoards) {
      if (board.el.contains(active)) return board
    }
  }
  if (
    shortcutPointer &&
    shortcutBoards.has(shortcutPointer) &&
    boardVisible(shortcutPointer.el) > 0
  ) {
    return shortcutPointer
  }
  let best: BoardEntry | null = null
  let bestScore = 0
  for (const board of shortcutBoards) {
    const score = boardVisible(board.el)
    if (score > bestScore) {
      best = board
      bestScore = score
    }
  }
  return best
}

function pressDrawnKey(host: HTMLElement, code: string, pressed: boolean) {
  for (const board of shortcutBoards) {
    if (!board.el.contains(host)) continue
    board.handlers.current.onDown(code, pressed)
    return
  }
}

function claimBoard(board: BoardEntry) {
  if (shortcutOwner && shortcutOwner !== board)
    shortcutOwner.handlers.current.onRelease()
  shortcutOwner = board
}

function onShortcutKeyDown(event: KeyboardEvent) {
  if (
    event.isComposing ||
    isEditableTarget(event.target) ||
    leaveToBrowser(event)
  )
    return
  if (event.key === 'Tab' || event.key.startsWith('Arrow')) return
  const board = pickShortcutBoard()
  if (!board) return
  if (modifierFromKey(event.key)) {
    if (event.repeat) return
    claimBoard(board)
    board.handlers.current.onHold(event.key, true)
    return
  }
  if (event.repeat || !KEY_CODE.test(event.code)) return
  claimBoard(board)
  event.preventDefault()
  board.handlers.current.onDown(event.code, true)
  board.handlers.current.onActivate(event.code, event)
}

function onShortcutKeyUp(event: KeyboardEvent) {
  if (modifierFromKey(event.key)) {
    shortcutOwner?.handlers.current.onHold(event.key, false)
    return
  }
  if (!KEY_CODE.test(event.code)) return
  shortcutOwner?.handlers.current.onDown(event.code, false)
}

function onShortcutWindowBlur() {
  shortcutOwner?.handlers.current.onRelease()
  shortcutOwner = null
}

function listenForShortcutKeys() {
  if (shortcutListening) return
  shortcutListening = true
  window.addEventListener('keydown', onShortcutKeyDown, true)
  window.addEventListener('keyup', onShortcutKeyUp)
  window.addEventListener('blur', onShortcutWindowBlur)
}

function TryBoard({
  label,
  noteId,
  onActivate,
  onHold,
  onRelease,
  children,
}: {
  label: string
  noteId: string
  onActivate: (code: string, source: KeySource) => void
  onHold: (key: string, down: boolean) => void
  onRelease: () => void
  children: ReactNode
}) {
  const boardRef = useRef<HTMLDivElement>(null)
  const [down, setDown] = useState<ReadonlySet<string>>(() => new Set())
  const handlers = useRef<BoardHandlers>({
    onActivate,
    onHold,
    onDown: () => {},
    onRelease,
  })

  useEffect(() => {
    handlers.current = {
      onActivate,
      onHold,
      onDown: (code, pressed) => {
        setDown((current) => {
          if (pressed === current.has(code)) return current
          const next = new Set(current)
          if (pressed) next.add(code)
          else next.delete(code)
          return next
        })
      },
      onRelease: () => {
        setDown(new Set())
        onRelease()
      },
    }
  })

  useEffect(() => {
    const el = boardRef.current
    if (!el) return
    const entry: BoardEntry = { el, handlers }
    shortcutBoards.add(entry)
    listenForShortcutKeys()
    return () => {
      shortcutBoards.delete(entry)
      if (shortcutPointer === entry) shortcutPointer = null
      if (shortcutOwner === entry) {
        entry.handlers.current.onRelease()
        shortcutOwner = null
      }
    }
  }, [])

  return (
    <div
      ref={boardRef}
      className="shortcut-board"
      role="group"
      aria-label={`${label}. Press a key on your keyboard, or turn a modifier on and press a key here.`}
      aria-describedby={noteId}
      tabIndex={0}
      onPointerEnter={() => {
        const el = boardRef.current
        if (!el) return
        for (const board of shortcutBoards) {
          if (board.el === el) shortcutPointer = board
        }
      }}
      onPointerLeave={() => {
        const el = boardRef.current
        if (shortcutPointer?.el === el) shortcutPointer = null
      }}
      onBlur={(event) => {
        const next = event.relatedTarget
        if (next instanceof Node && event.currentTarget.contains(next)) return
        handlers.current.onRelease()
      }}
    >
      <DownKeys.Provider value={down}>{children}</DownKeys.Provider>
    </div>
  )
}

function sourceFromHeld(held: Mods): KeySource {
  return {
    metaKey: held.command,
    ctrlKey: false,
    shiftKey: held.shift,
    altKey: held.alt,
  }
}

function Cluster({
  layout,
  roleFor,
  labelFor,
  onPress,
}: {
  layout: Layout
  roleFor: (code: string) => 'hit' | 'ghost' | undefined
  labelFor: (code: string, key: KeyDef) => string
  onPress: (code: string) => void
}) {
  const rows = SLASH_ROWS.map((row, index) => {
    const codes: string[] = [...row]
    if (index === SLASH_ROWS.length - 1 && layout.id === 'abnt2') {
      codes.push('IntlRo')
    }
    return codes
  })
  const far = layout.keys.KeyQ

  return (
    <div className="shortcut-cluster">
      {layout.id === 'mac-br' && far ? (
        <div className="shortcut-far">
          <KeyButton
            code="KeyQ"
            main={far.base}
            corner={cornerGlyph(layout, 'KeyQ')}
            role={roleFor('KeyQ')}
            label={labelFor('KeyQ', far)}
            onPress={() => onPress('KeyQ')}
          />
          <p>Far left of the board</p>
        </div>
      ) : null}
      <div className="shortcut-keys">
        {rows.map((row) => (
          <div className="shortcut-row" key={row.join('-')}>
            {row.map((code) => {
              const key = layout.keys[code]
              if (!key) return null
              return (
                <KeyButton
                  key={code}
                  code={code}
                  main={key.base}
                  corner={cornerGlyph(layout, code)}
                  role={roleFor(code)}
                  label={labelFor(code, key)}
                  onPress={() => onPress(code)}
                />
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

function promiseRole(layout: Layout, code: string) {
  if (code === layout.slashCode) return 'hit' as const
  if (code === 'Slash' && layout.keys.Slash?.base !== '/')
    return 'ghost' as const
  return undefined
}

function promiseKeyLabel(
  layout: Layout,
  platform: Platform,
  code: string,
  key: KeyDef
) {
  const role = promiseRole(layout, code)
  const glyph = speak(key.base)
  if (role === 'hit' && layout.slashMod === 'shift') {
    return `${glyph}, types slash with Shift`
  }
  if (role === 'hit' && layout.slashMod === 'option') {
    return `${glyph}, types slash with ${altName(platform)}`
  }
  if (role === 'hit') return `${glyph}, types slash`
  if (role === 'ghost') return `${glyph}, US slash position`
  return glyph
}

export function SlashPromiseDemo() {
  const [layoutId, setLayoutId] = useState<LayoutId>('us')
  const layoutTouched = useRef(false)
  const [platform, setPlatform] = useState<Platform>(detectPlatform)
  const [zoom, setZoom] = useState(100)
  const [open, setOpen] = useState(false)
  const [readout, setReadout] = useState<Readout>({ text: '' })
  const mods = useModifiers()
  const noteId = useId()
  const resetRef = useRef<HTMLButtonElement>(null)
  const { showActive: showResetMark, showResting: restResetMark } =
    useMarkerHighlight(resetRef)
  const layout = layouts[layoutId]
  const command = commandName(platform)

  useEffect(() => {
    return watchExampleLayouts({
      onLayouts(found, reason) {
        if (reason === 'read' && layoutTouched.current) return
        if (reason === 'change') layoutTouched.current = false
        setLayoutId(found.layout)
        if (reason === 'change') {
          setOpen(false)
          setReadout({ text: '' })
        }
      },
    })
  }, [])

  function activate(code: string, source: KeySource) {
    const key = layout.keys[code]
    const active = modsFor(mods.sticky, source)
    if (!key) {
      setReadout({
        text: `This layout has no ${code} key.`,
        eventCode: code,
      })
      return
    }
    const reported = reportedCharacter(key, active, platform)
    const produced = producedCharacter(key, active)
    const line = eventLine(reported, code)

    if (!active.command) {
      setReadout({
        text: `${line} Hold ${command} to try the shortcut.`,
        eventKey: reported,
        eventCode: code,
      })
      return
    }

    if (!active.alt && reported === '-') {
      const next = Math.max(40, zoom - 10)
      setZoom(next)
      setReadout({
        text: (
          <>
            {line} Zoomed to {next} percent. The browser took{' '}
            <code>{command} hyphen</code> before the app heard it.
          </>
        ),
        eventKey: reported,
        eventCode: code,
      })
      return
    }

    if (active.alt && (reported === '/' || produced === '/')) {
      setReadout({
        text: `${line} Typing a slash here takes ${altName(platform)}, which the hint never mentioned. Nothing opened.`,
        eventKey: reported,
        eventCode: code,
      })
      return
    }

    if (!active.alt && reported === '/') {
      const state = open ? 'closed' : 'opened'
      setOpen(!open)
      setReadout({
        text: (
          <>
            {line} The drawer {state}.
            {active.shift && code === 'Digit7' ? (
              <>
                {' '}
                The hint said <code>{command} slash</code>, not{' '}
                <code>{command} Shift 7</code>.
              </>
            ) : null}
            {code === 'IntlRo'
              ? ' A matcher looking for a key named Slash never fires, because this key is IntlRo.'
              : null}
          </>
        ),
        eventKey: reported,
        eventCode: code,
      })
      return
    }

    if (produced === '/' && reported !== '/') {
      setReadout({
        text: `${line} That types a slash, but the browser reports ${speak(reported)}, so a matcher looking for the slash character misses it.`,
        eventKey: reported,
        eventCode: code,
      })
      return
    }

    if (code === 'Slash') {
      setReadout({
        text: `${line} The key in the US slash position reported ${speak(reported)}. Nothing opened.`,
        eventKey: reported,
        eventCode: code,
      })
      return
    }

    setReadout({
      text: `${line} Nothing opened.`,
      eventKey: reported,
      eventCode: code,
    })
  }

  function press(code: string) {
    activate(code, sourceFromHeld(mods.held))
  }

  function reset() {
    setZoom(100)
    setOpen(false)
    mods.clear()
    setReadout({ text: '' })
  }

  const platformNote =
    platform === 'mac'
      ? 'With Command held, macOS reports the unshifted key.'
      : 'Windows reports the shifted character.'

  return (
    <figure className="writing-figure">
      <div className="shortcut-demo">
        <RadioRow
          legend="Layout"
          value={layoutId}
          options={layoutOrder.map((id) => ({
            id,
            name: layouts[id].name,
          }))}
          onChange={(id) => {
            layoutTouched.current = true
            setLayoutId(id)
            setOpen(false)
            setReadout({ text: '' })
          }}
        />
        <RadioRow
          legend="Reporting"
          value={platform}
          options={[
            { id: 'mac', name: 'macOS' },
            { id: 'windows', name: 'Windows' },
          ]}
          onChange={(id) => {
            setPlatform(id)
            setReadout({ text: '' })
          }}
        />
        <p
          id={noteId}
          className="shortcut-note"
          aria-live="polite"
          aria-atomic="true"
        >
          <SlashFacts layout={layout} platform={platform} /> {platformNote}
        </p>
        <div className="shortcut-stage">
          <p className="shortcut-zoom">
            Zoom <span className="shortcut-zoom-value">{zoom}%</span>
          </p>
          <div className="shortcut-line">
            <span>Keyboard shortcuts</span>
            <Caps platform={platform} glyph="/" glyphName="slash" />
          </div>
          {open ? (
            <div
              className="shortcut-drawer"
              role="region"
              aria-label="Keyboard shortcuts"
            >
              <div className="shortcut-line">
                <span>Search chats</span>
                <Caps platform={platform} glyph="K" glyphName="K" />
              </div>
              <div className="shortcut-line">
                <span>Keyboard shortcuts</span>
                <Caps platform={platform} glyph="/" glyphName="slash" />
              </div>
            </div>
          ) : null}
        </div>
        <TryBoard
          label="Keys for the shortcut as written"
          noteId={noteId}
          onActivate={activate}
          onHold={mods.hold}
          onRelease={mods.release}
        >
          <ModifierBar
            platform={platform}
            sticky={mods.sticky}
            held={mods.held}
            onToggle={mods.toggle}
          />
          <Cluster
            layout={layout}
            roleFor={(code) => promiseRole(layout, code)}
            labelFor={(code, key) =>
              promiseKeyLabel(layout, platform, code, key)
            }
            onPress={press}
          />
        </TryBoard>
        <Report readout={readout} />
        <button
          type="button"
          ref={resetRef}
          className="shortcut-reset marker-link"
          onClick={reset}
          onFocus={() => showResetMark()}
          onBlur={() => restResetMark(resetRef.current)}
          onPointerEnter={() => {
            playHoverSound()
            if (
              window.matchMedia('(hover: hover) and (pointer: fine)').matches
            ) {
              showResetMark()
            }
          }}
          onPointerLeave={() => restResetMark(resetRef.current)}
        >
          Reset
        </button>
      </div>
      <figcaption>
        The filled key types a slash. The dashed key is the US slash position
        when that key prints something else. The hint still says{' '}
        <code>{commandGlyph(platform)} /</code>.
      </figcaption>
    </figure>
  )
}

function bindingRole(layout: Layout, code: string) {
  if (code === 'Slash') return 'hit' as const
  if (code === layout.slashCode && code !== 'Slash') return 'ghost' as const
  return undefined
}

function bindingKeyLabel(layout: Layout, code: string, key: KeyDef) {
  const role = bindingRole(layout, code)
  const glyph = speak(key.base)
  if (role === 'hit') return `${glyph}, shortcut position`
  if (role === 'ghost') return `${glyph}, types slash`
  return glyph
}

function letterSummary(id: LetterLayoutId) {
  switch (id) {
    case 'us':
      return 'K is the key it is printed on.'
    case 'azerty':
      return 'K stays on the key that prints K. A and Q have swapped.'
    case 'qwertz':
      return 'K stays put. Y and Z have swapped.'
    case 'dvorak':
      return 'K has moved. The dashed key is where K sits on a US keyboard, and it prints T.'
    case 'el':
      return 'There is no Latin K. The shortcut falls back to the US position, which prints kappa.'
  }
}

function SlashFacts({
  layout,
  platform,
}: {
  layout: Layout
  platform: Platform
}) {
  const alt = altName(platform)
  switch (layout.id) {
    case 'us':
      return <>Slash is its own key, left of the right Shift.</>
    case 'sv':
    case 'de':
      return (
        <>
          Slash is <code>Shift 7</code>. The key in the US slash position types
          a hyphen.
        </>
      )
    case 'abnt2':
      return (
        <>
          Slash is the extra key before the right Shift. The US slash key types
          a semicolon.
        </>
      )
    case 'mac-br':
      return (
        <>
          Slash is <code>{alt} Q</code>, on the far left. The US slash key types
          a semicolon.
        </>
      )
  }
}

function BindingNote({
  layout,
  mapAvailable,
  platform,
}: {
  layout: Layout
  mapAvailable: boolean
  platform: Platform
}) {
  const chord = drawerChord(layout, true)
  const lead = !mapAvailable
    ? 'The layout map is missing. The cap keeps the US slash label, and the chord adds Shift so it stays off zoom. '
    : chord.alt
      ? `The slash position prints a hyphen, so the chord adds ${altName(platform)} and the cap shows hyphen. `
      : `The cap shows ${speak(chord.label)}, the glyph on the US slash position. `
  return (
    <>
      {lead}
      <SlashFacts layout={layout} platform={platform} />
    </>
  )
}

export function BindingDemo() {
  const [lettersId, setLettersId] = useState<LetterLayoutId>('us')
  const [layoutId, setLayoutId] = useState<LayoutId>('us')
  const lettersTouched = useRef(false)
  const layoutTouched = useRef(false)
  const [platform, setPlatform] = useState<Platform>(detectPlatform)
  const [mapMissing, setMapMissing] = useState(false)
  const [letterReadout, setLetterReadout] = useState<Readout>({ text: '' })
  const [punctReadout, setPunctReadout] = useState<Readout>({ text: '' })
  const letterMods = useModifiers()
  const punctMods = useModifiers()
  const letterNoteId = useId()
  const punctNoteId = useId()
  const letters = letterLayouts[lettersId]
  const layout = layouts[layoutId]
  const chord = drawerChord(layout, !mapMissing)
  const command = commandName(platform)
  const target = letterTarget(lettersId)

  useEffect(() => {
    return watchExampleLayouts({
      onLayouts(found, reason) {
        if (reason === 'change') {
          lettersTouched.current = false
          layoutTouched.current = false
        }
        if (!lettersTouched.current) {
          setLettersId(found.letters)
          if (reason === 'change') setLetterReadout({ text: '' })
        }
        if (!layoutTouched.current) {
          setLayoutId(found.layout)
          if (reason === 'change') setPunctReadout({ text: '' })
        }
      },
    })
  }, [])

  function pressLetter(code: string, source: KeySource) {
    const key = letters.keys[code]
    if (!key) return
    const active = modsFor(letterMods.sticky, source)
    const reported = reportedCharacter(key, active, platform)
    const line = eventLine(reported, code)
    if (!active.command) {
      setLetterReadout({
        text: `${line} Hold ${command} to try the shortcut.`,
        eventKey: reported,
        eventCode: code,
      })
      return
    }
    if (active.shift || active.alt) {
      setLetterReadout({
        text: (
          <>
            {line} That modifier is not part of <code>{command} K</code>.
          </>
        ),
        eventKey: reported,
        eventCode: code,
      })
      return
    }
    if (code === target) {
      const text =
        lettersId === 'el' ? (
          <>
            {line} <code>{command} K</code> fired from the US position. This
            layout has no Latin K to follow.
          </>
        ) : (
          <>
            {line} <code>{command} K</code> fired. It followed the key with K
            printed on it.
          </>
        )
      setLetterReadout({ text, eventKey: reported, eventCode: code })
      return
    }
    if (code === 'KeyK' && target !== 'KeyK') {
      setLetterReadout({
        text: `${line} That is where K sits on a US keyboard. Here it prints ${speak(key.base)}. The shortcut did not fire.`,
        eventKey: reported,
        eventCode: code,
      })
      return
    }
    setLetterReadout({
      text: (
        <>
          {line} That key prints {speak(key.base)}. <code>{command} K</code> did
          not fire.
        </>
      ),
      eventKey: reported,
      eventCode: code,
    })
  }

  function pressPunct(code: string, source: KeySource) {
    const key = layout.keys[code]
    const active = modsFor(punctMods.sticky, source)
    if (!key) {
      setPunctReadout({
        text: `This layout has no ${code} key.`,
        eventCode: code,
      })
      return
    }
    const reported = reportedCharacter(key, active, platform)
    const produced = producedCharacter(key, active)
    const line = eventLine(reported, code)
    const matches =
      code === chord.code &&
      active.command &&
      active.shift === chord.shift &&
      active.alt === chord.alt

    if (matches) {
      const how = mapMissing
        ? 'The layout map is missing, so the hint keeps the US label and Shift keeps the chord off zoom.'
        : chord.alt
          ? `The hint shows ${speak(chord.label)}, with ${altName(platform)} so it stays clear of zoom.`
          : `The hint shows ${speak(chord.label)}, which is what that key prints.`
      setPunctReadout({
        text: `${line} The shortcut fired. ${how}`,
        eventKey: reported,
        eventCode: code,
      })
      return
    }

    if (
      active.command &&
      !active.alt &&
      !active.shift &&
      reported === '-' &&
      code === 'Slash'
    ) {
      setPunctReadout({
        text: (
          <>
            {line} The browser would zoom out on <code>{command} hyphen</code>{' '}
            before the app saw it. The shortcut is waiting for a different
            chord.
          </>
        ),
        eventKey: reported,
        eventCode: code,
      })
      return
    }

    if (!active.command) {
      setPunctReadout({
        text: `${line} Hold ${command} to try the shortcut.`,
        eventKey: reported,
        eventCode: code,
      })
      return
    }

    if (produced === '/' && code !== 'Slash') {
      setPunctReadout({
        text: `${line} That key types a slash, and its code is ${code}. The shortcut is bound to the slash position, so it did not fire.`,
        eventKey: reported,
        eventCode: code,
      })
      return
    }

    setPunctReadout({
      text: `${line} That chord did not match the hint.`,
      eventKey: reported,
      eventCode: code,
    })
  }

  return (
    <figure className="writing-figure">
      <div className="shortcut-demo">
        <RadioRow
          legend="Reporting"
          value={platform}
          options={[
            { id: 'mac', name: 'macOS' },
            { id: 'windows', name: 'Windows' },
          ]}
          onChange={setPlatform}
        />
        <div className="shortcut-part">
          <RadioRow
            legend="Letters"
            value={lettersId}
            options={letterOrder.map((id) => ({
              id,
              name: letterLayouts[id].name,
            }))}
            onChange={(id) => {
              lettersTouched.current = true
              setLettersId(id)
            }}
          />
          <p
            id={letterNoteId}
            className="shortcut-note"
            aria-live="polite"
            aria-atomic="true"
          >
            {letterSummary(lettersId)}
          </p>
          <div className="shortcut-line">
            <span>Search chats</span>
            <Caps platform={platform} glyph="K" glyphName="K" />
          </div>
          <TryBoard
            label="Letter keys"
            noteId={letterNoteId}
            onActivate={pressLetter}
            onHold={letterMods.hold}
            onRelease={letterMods.release}
          >
            <ModifierBar
              platform={platform}
              sticky={letterMods.sticky}
              held={letterMods.held}
              onToggle={letterMods.toggle}
            />
            <div className="shortcut-letters" role="presentation">
              {LETTER_ROWS.map((row) => (
                <div
                  className="shortcut-row"
                  data-len={row.length}
                  key={row[0]}
                >
                  {row.map((code) => {
                    const key = letters.keys[code]
                    if (!key) return null
                    const role =
                      code === target
                        ? 'hit'
                        : code === 'KeyK' && target !== 'KeyK'
                          ? 'ghost'
                          : undefined
                    const label =
                      lettersId === 'el' && code === 'KeyK'
                        ? 'kappa, US position of K, no Latin letters'
                        : role === 'hit'
                          ? `${speak(key.base)}, the key the shortcut follows`
                          : role === 'ghost'
                            ? `${speak(key.base)}, US position of K`
                            : speak(key.base)
                    return (
                      <KeyButton
                        key={code}
                        code={code}
                        main={key.base}
                        corner={key.shift}
                        role={role}
                        label={label}
                        onPress={() =>
                          pressLetter(code, sourceFromHeld(letterMods.held))
                        }
                      />
                    )
                  })}
                </div>
              ))}
            </div>
          </TryBoard>
          <Report readout={letterReadout} />
        </div>

        <div className="shortcut-part">
          <RadioRow
            legend="Punctuation"
            value={layoutId}
            options={layoutOrder.map((id) => ({
              id,
              name: layouts[id].name,
            }))}
            onChange={(id) => {
              layoutTouched.current = true
              setLayoutId(id)
            }}
          />
          <div className="shortcut-field">
            <Check
              checked={mapMissing}
              onChange={setMapMissing}
              label="Layout map unavailable"
            />
          </div>
          <p
            id={punctNoteId}
            className="shortcut-note"
            aria-live="polite"
            aria-atomic="true"
          >
            <BindingNote
              layout={layout}
              mapAvailable={!mapMissing}
              platform={platform}
            />
          </p>
          <div className="shortcut-line">
            <span>Keyboard shortcuts</span>
            <Caps
              platform={platform}
              shift={chord.shift}
              alt={chord.alt}
              glyph={chord.label}
              glyphName={speak(chord.label)}
            />
          </div>
          <TryBoard
            label="Punctuation keys"
            noteId={punctNoteId}
            onActivate={pressPunct}
            onHold={punctMods.hold}
            onRelease={punctMods.release}
          >
            <ModifierBar
              platform={platform}
              sticky={punctMods.sticky}
              held={punctMods.held}
              onToggle={punctMods.toggle}
            />
            <Cluster
              layout={layout}
              roleFor={(code) => bindingRole(layout, code)}
              labelFor={(code, key) => bindingKeyLabel(layout, code, key)}
              onPress={(code) =>
                pressPunct(code, sourceFromHeld(punctMods.held))
              }
            />
          </TryBoard>
          <Report readout={punctReadout} />
        </div>
      </div>
      <figcaption>
        The filled key is the one the shortcut uses. Letters follow the glyph.
        Punctuation follows the position, and the cap shows what that position
        prints. The dashed key is the other place a slash can hide.
      </figcaption>
    </figure>
  )
}

export function SequenceDemo() {
  const [platform] = useState<Platform>(detectPlatform)
  const [mode, setMode] = useState<'letters' | 'modifier'>('letters')
  const [step, setStep] = useState<0 | 1>(0)
  const [readout, setReadout] = useState<Readout>({ text: '' })
  const mods = useModifiers()
  const noteId = useId()
  const command = commandName(platform)
  const alt = altName(platform)

  function choose(next: 'letters' | 'modifier') {
    setMode(next)
    setStep(0)
    setReadout({ text: '' })
  }

  function activate(code: string, source: KeySource) {
    const active = modsFor(mods.sticky, source)
    if (mode === 'letters') {
      if (active.command || active.alt || active.shift) {
        setStep(0)
        setReadout({
          text: 'Sequence shortcuts listen for the letters alone. That chord had a modifier, so it did not fire.',
        })
        return
      }
      if (code === 'KeyG' && step === 0) {
        setStep(1)
        setReadout({ text: 'G. Now A.' })
        return
      }
      if (code === 'KeyA' && step === 1) {
        setStep(0)
        setReadout({
          text: (
            <>
              Opened. The sequence was <code>G, then A</code>.
            </>
          ),
        })
        return
      }
      setStep(0)
      setReadout({ text: 'Sequence cancelled.' })
      return
    }
    if (code === 'KeyA' && active.command && active.alt && !active.shift) {
      setReadout({
        text: (
          <>
            Opened. The modifier form is <code>{`${command} ${alt} A`}</code>.
          </>
        ),
      })
      return
    }
    if (
      (code === 'KeyG' || code === 'KeyA') &&
      !active.command &&
      !active.alt
    ) {
      setReadout({
        text: 'That typed a letter. With the modifier form on, the sequence does not fire.',
      })
      return
    }
    setReadout({
      text: (
        <>
          That chord did not match <code>{`${command} ${alt} A`}</code>.
        </>
      ),
    })
  }

  const note =
    mode === 'letters' ? (
      <>
        Press <code>G, then A</code>, with no modifier.
      </>
    ) : (
      <>
        Press <code>{`${command} ${alt} A`}</code>. The letters alone will not
        fire.
      </>
    )

  return (
    <figure className="writing-figure">
      <div className="shortcut-demo">
        <RadioRow
          legend="Sequence shortcuts"
          value={mode}
          options={[
            { id: 'letters', name: <code>G then A</code> },
            { id: 'modifier', name: 'With a modifier' },
          ]}
          onChange={choose}
        />
        <p
          id={noteId}
          className="shortcut-note"
          aria-live="polite"
          aria-atomic="true"
        >
          {note}
        </p>
        <div className="shortcut-line">
          <span>Go to chats</span>
          {mode === 'letters' ? (
            <span className="shortcut-caps" role="img" aria-label="G then A">
              <Cap>G</Cap>
              <span className="shortcut-then" aria-hidden="true">
                then
              </span>
              <Cap>A</Cap>
            </span>
          ) : (
            <Caps platform={platform} alt glyph="A" glyphName="A" />
          )}
        </div>
        <TryBoard
          label="Sequence keys"
          noteId={noteId}
          onActivate={activate}
          onHold={mods.hold}
          onRelease={mods.release}
        >
          <ModifierBar
            platform={platform}
            sticky={mods.sticky}
            held={mods.held}
            onToggle={mods.toggle}
          />
          <div className="shortcut-keys shortcut-pair">
            <div className="shortcut-row">
              {(['KeyG', 'KeyA'] as const).map((code) => (
                <KeyButton
                  key={code}
                  code={code}
                  main={code === 'KeyG' ? 'G' : 'A'}
                  corner=""
                  label={code === 'KeyG' ? 'G' : 'A'}
                  onPress={() => activate(code, sourceFromHeld(mods.held))}
                />
              ))}
            </div>
          </div>
        </TryBoard>
        <Report readout={readout} />
      </div>
      <figcaption>
        <code>G then A</code>, or the same action behind{' '}
        <code>{`${command} ${alt} A`}</code>. The hint follows the setting.
      </figcaption>
    </figure>
  )
}
