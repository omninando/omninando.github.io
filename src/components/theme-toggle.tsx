import {
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type PointerEvent,
} from 'react'
import { playThemeToggleSound } from '../helpers/hover-sound'

type Theme = 'light' | 'dark' | null

const themeListeners = new Set<() => void>()

function systemMedia() {
  return window.matchMedia('(prefers-color-scheme: dark)')
}

function subscribeSystem(notify: () => void) {
  const media = systemMedia()
  media.addEventListener('change', notify)
  return () => media.removeEventListener('change', notify)
}

function systemIsDark() {
  return systemMedia().matches
}

const parseTheme = (value: string | null): Theme =>
  value === 'light' || value === 'dark' ? value : null

function storedTheme() {
  return parseTheme(document.documentElement.getAttribute('data-theme'))
}

function emitTheme() {
  themeListeners.forEach((notify) => notify())
}

function writeStoredTheme(theme: Theme) {
  const root = document.documentElement
  if (theme) root.setAttribute('data-theme', theme)
  else root.removeAttribute('data-theme')
}

function subscribeStored(notify: () => void) {
  themeListeners.add(notify)
  const onStorage = (event: StorageEvent) => {
    if (event.key !== 'theme' && event.key !== null) return
    writeStoredTheme(parseTheme(event.newValue))
    notify()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    themeListeners.delete(notify)
    window.removeEventListener('storage', onStorage)
  }
}

function subscribeBrowser(notify: () => void) {
  return () => {
    void notify
  }
}

export default function ThemeToggle() {
  // Server HTML and the hydration render share one snapshot. The client
  // snapshot catches up afterwards, so the inline theme script is not cleared
  // before React has read it.
  const isBrowser = useSyncExternalStore(
    subscribeBrowser,
    () => true,
    () => false,
  )
  const theme = useSyncExternalStore(subscribeStored, storedTheme, () => null)
  const systemDark = useSyncExternalStore(
    subscribeSystem,
    systemIsDark,
    () => false,
  )
  const soundedFromPointer = useRef(false)
  const dark = theme === null ? systemDark : theme === 'dark'

  useLayoutEffect(() => {
    if (!isBrowser) return
    const root = document.documentElement
    const onDocument = parseTheme(root.getAttribute('data-theme'))
    if (theme === null && onDocument) return

    // Cut color transitions for one frame so links don't animate through
    // unreadable mid-tones while --paper flips (especially dark → light).
    root.classList.add('theme-switching')

    writeStoredTheme(theme)

    document
      .querySelector('meta[name="color-scheme"]')
      ?.setAttribute('content', theme ?? 'light dark')
    document
      .querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
      .forEach((meta) => {
        const scheme = theme ?? (meta.media.includes('dark') ? 'dark' : 'light')
        meta.content = scheme === 'dark' ? '#141414' : '#fbfbfb'
      })

    const unlock = () => root.classList.remove('theme-switching')
    let innerFrame = 0
    const outerFrame = requestAnimationFrame(() => {
      innerFrame = requestAnimationFrame(unlock)
    })
    return () => {
      cancelAnimationFrame(outerFrame)
      cancelAnimationFrame(innerFrame)
      unlock()
    }
  }, [isBrowser, theme])

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return
    // Sound on finger-down. The theme still switches on click, so a press
    // that turns into a scroll does not flip the theme. Before the first
    // gesture has unlocked audio, finger-down cannot start it; click plays it.
    if (!playThemeToggleSound(!dark, true)) return
    soundedFromPointer.current = true
    window.setTimeout(() => {
      soundedFromPointer.current = false
    }, 2000)
  }

  function toggle() {
    const next = dark ? 'light' : 'dark'
    const play = !soundedFromPointer.current
    soundedFromPointer.current = false
    writeStoredTheme(next)
    try {
      localStorage.setItem('theme', next)
    } catch {
      // The switch still works for this visit if storage is unavailable.
    }
    emitTheme()
    if (play) playThemeToggleSound(next === 'dark')
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      role="switch"
      aria-label="Dark mode"
      aria-checked={dark}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      onPointerDown={onPointerDown}
      onClick={toggle}
    >
      <svg
        className="theme-icon theme-icon-sun"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path
          d="M12 3v2m0 14v2M3 12h2m14 0h2M5.64 5.64l1.42 1.42m9.88 9.88 1.42 1.42M5.64 18.36l1.42-1.42m9.88-9.88 1.42-1.42"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <svg
        className="theme-icon theme-icon-moon"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        {/* Area centroid shares the sun's center, so the mark does not jump. */}
        <path d="M12.46 2.11a8 8 0 1 0 9.3 11.55A7.8 7.8 0 0 1 12.46 2.11Z" />
      </svg>
    </button>
  )
}
