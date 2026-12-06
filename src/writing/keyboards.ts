export type Platform = 'mac' | 'windows'

export type Mods = {
  command: boolean
  shift: boolean
  alt: boolean
}

export type KeyDef = {
  base: string
  shift: string
  /** Glyph produced with Option on a Mac, or AltGr on Windows, when it matters. */
  alt?: string
}

export type LayoutId = 'us' | 'sv' | 'de' | 'abnt2' | 'mac-br'

export type LetterLayoutId = 'us' | 'azerty' | 'qwertz' | 'dvorak' | 'el'

export type SlashMod = 'none' | 'shift' | 'option'

export type Layout = {
  id: LayoutId
  name: string
  keys: Record<string, KeyDef>
  /** Physical key that types a slash, and the modifier it needs. */
  slashCode: string
  slashMod: SlashMod
}

const SPOKEN: Record<string, string> = {
  '/': 'slash',
  '?': 'question mark',
  '-': 'hyphen',
  '—': 'hyphen',
  _: 'underscore',
  ';': 'semicolon',
  ':': 'colon',
  ',': 'comma',
  '.': 'period',
  "'": 'apostrophe',
  '"': 'quote',
  '[': 'left bracket',
  ']': 'right bracket',
  '{': 'left brace',
  '}': 'right brace',
  '+': 'plus',
  '=': 'equals',
  '*': 'asterisk',
  '&': 'ampersand',
  '`': 'backtick',
  '´': 'acute',
  '¨': 'diaeresis',
  '^': 'circumflex',
  '~': 'tilde',
  ß: 'eszett',
  å: 'a ring',
  ä: 'a umlaut',
  ö: 'o umlaut',
  ü: 'u umlaut',
  ç: 'c cedilla',
  '·': 'blank',
  α: 'alpha',
  β: 'beta',
  γ: 'gamma',
  δ: 'delta',
  ε: 'epsilon',
  ζ: 'zeta',
  η: 'eta',
  θ: 'theta',
  ι: 'iota',
  κ: 'kappa',
  λ: 'lambda',
  μ: 'mu',
  ν: 'nu',
  ξ: 'xi',
  ο: 'omicron',
  π: 'pi',
  ρ: 'rho',
  ς: 'final sigma',
  σ: 'sigma',
  τ: 'tau',
  υ: 'upsilon',
  φ: 'phi',
  χ: 'chi',
  ψ: 'psi',
  ω: 'omega',
}

function cap(base: string, shift: string, alt?: string): KeyDef {
  return alt ? { base, shift, alt } : { base, shift }
}

export const SLASH_ROWS = [
  ['Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'],
  ['KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight'],
  ['KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'],
  ['KeyM', 'Comma', 'Period', 'Slash'],
] as const

const usCluster: Record<string, KeyDef> = {
  Digit7: cap('7', '&'),
  Digit8: cap('8', '*'),
  Digit9: cap('9', '('),
  Digit0: cap('0', ')'),
  Minus: cap('-', '_'),
  Equal: cap('=', '+'),
  KeyQ: cap('Q', 'Q'),
  KeyW: cap('W', 'W'),
  KeyU: cap('U', 'U'),
  KeyI: cap('I', 'I'),
  KeyO: cap('O', 'O'),
  KeyP: cap('P', 'P'),
  BracketLeft: cap('[', '{'),
  BracketRight: cap(']', '}'),
  KeyJ: cap('J', 'J'),
  KeyK: cap('K', 'K'),
  KeyL: cap('L', 'L'),
  Semicolon: cap(';', ':'),
  Quote: cap("'", '"'),
  KeyM: cap('M', 'M'),
  Comma: cap(',', '<'),
  Period: cap('.', '>'),
  Slash: cap('/', '?'),
}

export const layouts: Record<LayoutId, Layout> = {
  us: {
    id: 'us',
    name: 'US',
    keys: usCluster,
    slashCode: 'Slash',
    slashMod: 'none',
  },
  sv: {
    id: 'sv',
    name: 'Swedish',
    slashCode: 'Digit7',
    slashMod: 'shift',
    keys: {
      ...usCluster,
      Digit7: cap('7', '/'),
      Digit8: cap('8', '('),
      Digit9: cap('9', ')'),
      Digit0: cap('0', '='),
      Minus: cap('+', '?'),
      Equal: cap('´', '`'),
      BracketLeft: cap('å', 'Å'),
      BracketRight: cap('¨', '^'),
      Semicolon: cap('ö', 'Ö'),
      Quote: cap('ä', 'Ä'),
      Comma: cap(',', ';'),
      Period: cap('.', ':'),
      Slash: cap('-', '_'),
    },
  },
  de: {
    id: 'de',
    name: 'German',
    slashCode: 'Digit7',
    slashMod: 'shift',
    keys: {
      ...usCluster,
      Digit7: cap('7', '/'),
      Digit8: cap('8', '('),
      Digit9: cap('9', ')'),
      Digit0: cap('0', '='),
      Minus: cap('ß', '?'),
      Equal: cap('´', '`'),
      BracketLeft: cap('ü', 'Ü'),
      BracketRight: cap('+', '*'),
      Semicolon: cap('ö', 'Ö'),
      Quote: cap('ä', 'Ä'),
      Slash: cap('-', '_'),
    },
  },
  abnt2: {
    id: 'abnt2',
    name: 'Brazilian ABNT2',
    slashCode: 'IntlRo',
    slashMod: 'none',
    keys: {
      ...usCluster,
      KeyQ: cap('Q', 'Q', '/'),
      KeyW: cap('W', 'W', '?'),
      BracketLeft: cap('´', '`'),
      BracketRight: cap('[', '{'),
      Semicolon: cap('ç', 'Ç'),
      Quote: cap('~', '^'),
      Slash: cap(';', ':'),
      IntlRo: cap('/', '?'),
    },
  },
  'mac-br': {
    id: 'mac-br',
    name: 'Brazilian on a Mac',
    slashCode: 'KeyQ',
    slashMod: 'option',
    keys: {
      ...usCluster,
      KeyQ: cap('Q', 'Q', '/'),
      KeyW: cap('W', 'W', '?'),
      BracketLeft: cap('´', '`'),
      BracketRight: cap('[', '{'),
      Semicolon: cap('ç', 'Ç'),
      Quote: cap('~', '^'),
      Slash: cap(';', ':'),
    },
  },
}

export const layoutOrder: LayoutId[] = ['us', 'sv', 'de', 'abnt2', 'mac-br']

export const LETTER_ROWS = [
  [
    'KeyQ',
    'KeyW',
    'KeyE',
    'KeyR',
    'KeyT',
    'KeyY',
    'KeyU',
    'KeyI',
    'KeyO',
    'KeyP',
  ],
  ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL'],
  ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM'],
] as const

const usLetters: Record<string, KeyDef> = {
  KeyQ: cap('Q', 'Q'),
  KeyW: cap('W', 'W'),
  KeyE: cap('E', 'E'),
  KeyR: cap('R', 'R'),
  KeyT: cap('T', 'T'),
  KeyY: cap('Y', 'Y'),
  KeyU: cap('U', 'U'),
  KeyI: cap('I', 'I'),
  KeyO: cap('O', 'O'),
  KeyP: cap('P', 'P'),
  KeyA: cap('A', 'A'),
  KeyS: cap('S', 'S'),
  KeyD: cap('D', 'D'),
  KeyF: cap('F', 'F'),
  KeyG: cap('G', 'G'),
  KeyH: cap('H', 'H'),
  KeyJ: cap('J', 'J'),
  KeyK: cap('K', 'K'),
  KeyL: cap('L', 'L'),
  KeyZ: cap('Z', 'Z'),
  KeyX: cap('X', 'X'),
  KeyC: cap('C', 'C'),
  KeyV: cap('V', 'V'),
  KeyB: cap('B', 'B'),
  KeyN: cap('N', 'N'),
  KeyM: cap('M', 'M'),
}

export const letterLayouts: Record<
  LetterLayoutId,
  { id: LetterLayoutId; name: string; keys: Record<string, KeyDef> }
> = {
  us: { id: 'us', name: 'US', keys: usLetters },
  azerty: {
    id: 'azerty',
    name: 'AZERTY',
    keys: {
      ...usLetters,
      KeyQ: cap('A', 'A'),
      KeyW: cap('Z', 'Z'),
      KeyA: cap('Q', 'Q'),
      KeyZ: cap('W', 'W'),
      KeyM: cap(',', '?'),
    },
  },
  qwertz: {
    id: 'qwertz',
    name: 'QWERTZ',
    keys: {
      ...usLetters,
      KeyY: cap('Z', 'Z'),
      KeyZ: cap('Y', 'Y'),
    },
  },
  dvorak: {
    id: 'dvorak',
    name: 'Dvorak',
    keys: {
      KeyQ: cap("'", '"'),
      KeyW: cap(',', '<'),
      KeyE: cap('.', '>'),
      KeyR: cap('P', 'P'),
      KeyT: cap('Y', 'Y'),
      KeyY: cap('F', 'F'),
      KeyU: cap('G', 'G'),
      KeyI: cap('C', 'C'),
      KeyO: cap('R', 'R'),
      KeyP: cap('L', 'L'),
      KeyA: cap('A', 'A'),
      KeyS: cap('O', 'O'),
      KeyD: cap('E', 'E'),
      KeyF: cap('U', 'U'),
      KeyG: cap('I', 'I'),
      KeyH: cap('D', 'D'),
      KeyJ: cap('H', 'H'),
      KeyK: cap('T', 'T'),
      KeyL: cap('N', 'N'),
      KeyZ: cap(';', ':'),
      KeyX: cap('Q', 'Q'),
      KeyC: cap('J', 'J'),
      KeyV: cap('K', 'K'),
      KeyB: cap('X', 'X'),
      KeyN: cap('B', 'B'),
      KeyM: cap('M', 'M'),
    },
  },
  el: {
    id: 'el',
    name: 'Greek',
    keys: {
      KeyQ: cap(';', ':'),
      KeyW: cap('ς', '΅'),
      KeyE: cap('ε', 'Ε'),
      KeyR: cap('ρ', 'Ρ'),
      KeyT: cap('τ', 'Τ'),
      KeyY: cap('υ', 'Υ'),
      KeyU: cap('θ', 'Θ'),
      KeyI: cap('ι', 'Ι'),
      KeyO: cap('ο', 'Ο'),
      KeyP: cap('π', 'Π'),
      KeyA: cap('α', 'Α'),
      KeyS: cap('σ', 'Σ'),
      KeyD: cap('δ', 'Δ'),
      KeyF: cap('φ', 'Φ'),
      KeyG: cap('γ', 'Γ'),
      KeyH: cap('η', 'Η'),
      KeyJ: cap('ξ', 'Ξ'),
      KeyK: cap('κ', 'Κ'),
      KeyL: cap('λ', 'Λ'),
      KeyZ: cap('ζ', 'Ζ'),
      KeyX: cap('χ', 'Χ'),
      KeyC: cap('ψ', 'Ψ'),
      KeyV: cap('ω', 'Ω'),
      KeyB: cap('β', 'Β'),
      KeyN: cap('ν', 'Ν'),
      KeyM: cap('μ', 'Μ'),
    },
  },
}

export const letterOrder: LetterLayoutId[] = [
  'us',
  'azerty',
  'qwertz',
  'dvorak',
  'el',
]

export function detectPlatform(): Platform {
  if (typeof navigator === 'undefined') return 'mac'
  return /Mac|iPhone|iPad/.test(navigator.userAgent) ? 'mac' : 'windows'
}

export function commandName(platform: Platform) {
  return platform === 'mac' ? 'Command' : 'Ctrl'
}

export function altName(platform: Platform) {
  return platform === 'mac' ? 'Option' : 'Alt'
}

export function commandGlyph(platform: Platform) {
  return platform === 'mac' ? '⌘' : 'Ctrl'
}

export function altGlyph(platform: Platform) {
  return platform === 'mac' ? '⌥' : 'Alt'
}

export function speak(char: string) {
  const named = SPOKEN[char] ?? SPOKEN[char.toLowerCase()]
  if (!named) return /^[a-z]$/i.test(char) ? char.toUpperCase() : char
  if (char.toLowerCase() !== char) return `capital ${named}`
  return named
}

/** The character a person means to type, including Shift and Option. */
export function producedCharacter(key: KeyDef, mods: Mods) {
  if (mods.alt && key.alt) return key.alt
  if (mods.shift) return key.shift
  return key.base
}

/**
 * What `event.key` reports. macOS reports the unshifted character while
 * Command is held, so Command Shift 7 reports 7, not slash.
 */
export function reportedCharacter(key: KeyDef, mods: Mods, platform: Platform) {
  if (platform === 'mac' && mods.command) {
    if (mods.alt && key.alt) return key.alt
    return key.base
  }
  return producedCharacter(key, mods)
}

export function cornerGlyph(layout: Layout, code: string) {
  const key = layout.keys[code]
  if (!key) return ''
  if (code === layout.slashCode && layout.slashMod === 'option')
    return key.alt ?? '/'
  if (code === layout.slashCode && layout.slashMod === 'shift') return '/'
  return key.shift
}

export type Chord = {
  code: string
  shift: boolean
  alt: boolean
  /** Glyph printed on the cap. US slash when the layout map is missing. */
  label: string
}

/** Punctuation is bound to the US slash position. The cap shows that key. */
export function drawerChord(layout: Layout, mapAvailable: boolean): Chord {
  if (!mapAvailable) {
    return { code: 'Slash', shift: true, alt: false, label: '/' }
  }
  const label = layout.keys.Slash?.base ?? '/'
  if (label === '-') {
    return { code: 'Slash', shift: false, alt: true, label }
  }
  return { code: 'Slash', shift: false, alt: false, label }
}

/** Code of the key that prints K, or null when the layout has no Latin K. */
export function latinKCode(layout: LetterLayoutId) {
  if (layout === 'el') return null
  const found = Object.entries(letterLayouts[layout].keys).find(
    ([, key]) => key.base.toUpperCase() === 'K'
  )
  return found?.[0] ?? null
}

export function letterTarget(layout: LetterLayoutId) {
  return latinKCode(layout) ?? 'KeyK'
}

export function modifierFromKey(key: string): keyof Mods | null {
  if (key === 'Meta' || key === 'OS' || key === 'Control') return 'command'
  if (key === 'Shift') return 'shift'
  if (key === 'Alt' || key === 'AltGraph') return 'alt'
  return null
}

type LayoutMapLike = {
  get(code: string): string | undefined
}

function layoutGlyph(map: LayoutMapLike, code: string) {
  return (map.get(code) ?? '').normalize('NFC').toLowerCase()
}

/** Pick an example layout from a Keyboard Layout API map. Anything else is US. */
export function exampleLayoutsFromMap(map: LayoutMapLike): {
  layout: LayoutId
  letters: LetterLayoutId
} {
  const q = layoutGlyph(map, 'KeyQ')
  const a = layoutGlyph(map, 'KeyA')
  const y = layoutGlyph(map, 'KeyY')
  const z = layoutGlyph(map, 'KeyZ')
  const w = layoutGlyph(map, 'KeyW')
  const s = layoutGlyph(map, 'KeyS')
  const d = layoutGlyph(map, 'KeyD')

  let letters: LetterLayoutId = 'us'
  if (a === 'α' || s === 'σ') letters = 'el'
  else if (q === 'a' && a === 'q') letters = 'azerty'
  else if ((q === "'" || w === ',') && s === 'o' && d === 'e')
    letters = 'dvorak'
  else if (y === 'z' && z === 'y') letters = 'qwertz'

  const semicolon = layoutGlyph(map, 'Semicolon')
  const slash = layoutGlyph(map, 'Slash')
  const intl = layoutGlyph(map, 'IntlRo')
  const minus = layoutGlyph(map, 'Minus')
  const bracket = layoutGlyph(map, 'BracketLeft')

  let layout: LayoutId = 'us'
  if (semicolon === 'ç' && slash === ';') {
    layout = intl === '/' ? 'abnt2' : 'mac-br'
  } else if (minus === 'ß' || bracket === 'ü') {
    layout = 'de'
  } else if (bracket === 'å' || minus === '+') {
    layout = 'sv'
  }

  return { layout, letters }
}

export type ExampleLayouts = {
  layout: LayoutId
  letters: LetterLayoutId
}

type LayoutWatcher = {
  onLayouts: (found: ExampleLayouts, reason: 'read' | 'change') => void
}

type LayoutKeyboard = EventTarget & {
  getLayoutMap?: () => Promise<LayoutMapLike>
}

function readerKeyboard(): LayoutKeyboard | null {
  const keyboard = (navigator as Navigator & { keyboard?: LayoutKeyboard })
    .keyboard
  return keyboard ?? null
}

function layoutsFromMap(map: LayoutMapLike): ExampleLayouts {
  return exampleLayoutsFromMap({
    get(code) {
      const value = map.get(code)
      return value ? value : undefined
    },
  })
}

const layoutWatchers = new Set<LayoutWatcher>()
let layoutListening = false
let layoutPoll: number | null = null
let announced: ExampleLayouts | null = null
let layoutReading = false
let layoutRefreshAgain = false

function readLayouts(): Promise<ExampleLayouts | null> {
  const keyboard = readerKeyboard()
  if (!keyboard?.getLayoutMap) return Promise.resolve(null)
  try {
    return Promise.resolve(keyboard.getLayoutMap())
      .then((map) => {
        try {
          return layoutsFromMap(map)
        } catch {
          return null
        }
      })
      .catch(() => null)
  } catch {
    return Promise.resolve(null)
  }
}

function publish(found: ExampleLayouts) {
  const previous = announced
  announced = found
  const reason = previous ? 'change' : 'read'
  if (
    previous &&
    previous.layout === found.layout &&
    previous.letters === found.letters
  ) {
    return
  }
  for (const watcher of layoutWatchers) watcher.onLayouts(found, reason)
}

function refreshLayouts() {
  if (layoutReading) {
    layoutRefreshAgain = true
    return
  }
  layoutReading = true
  void readLayouts()
    .then((found) => {
      if (found) publish(found)
    })
    .catch(() => undefined)
    .finally(() => {
      layoutReading = false
      if (!layoutRefreshAgain) return
      layoutRefreshAgain = false
      refreshLayouts()
    })
}

function onLayoutSignal() {
  refreshLayouts()
}

function onVisibility() {
  if (document.visibilityState === 'hidden') return
  refreshLayouts()
}

/** Chromium often never fires layoutchange, so the map is read again on a timer. */
function startLayoutWatch() {
  if (layoutListening) return
  layoutListening = true
  try {
    const keyboard = readerKeyboard()
    keyboard?.addEventListener('layoutchange', onLayoutSignal)
    window.addEventListener('focus', onLayoutSignal)
    document.addEventListener('visibilitychange', onVisibility)
    layoutPoll = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return
      refreshLayouts()
    }, 400)
  } catch {
    layoutListening = false
  }
}

function stopLayoutWatch() {
  if (!layoutListening) return
  layoutListening = false
  readerKeyboard()?.removeEventListener('layoutchange', onLayoutSignal)
  window.removeEventListener('focus', onLayoutSignal)
  document.removeEventListener('visibilitychange', onVisibility)
  if (layoutPoll !== null) {
    window.clearInterval(layoutPoll)
    layoutPoll = null
  }
}

/** Read the layout map, then again when the keyboard layout changes. */
export function watchExampleLayouts(watcher: LayoutWatcher) {
  layoutWatchers.add(watcher)
  startLayoutWatch()
  if (announced) watcher.onLayouts(announced, 'read')
  refreshLayouts()
  return () => {
    layoutWatchers.delete(watcher)
    if (layoutWatchers.size === 0) stopLayoutWatch()
  }
}
