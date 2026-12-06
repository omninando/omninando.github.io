import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent,
} from 'react'
import { playThemeToggleSound } from '../helpers/hover-sound'

type Theme = 'light' | 'dark' | null

const system = window.matchMedia('(prefers-color-scheme: dark)')
const isSystemDark = () => system.matches
const subscribe = (notify: () => void) => {
  system.addEventListener('change', notify)
  return () => system.removeEventListener('change', notify)
}
const parseTheme = (value: string | null): Theme =>
  value === 'light' || value === 'dark' ? value : null

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() =>
    parseTheme(document.documentElement.getAttribute('data-theme'))
  )
  const soundedFromPointer = useRef(false)
  const systemDark = useSyncExternalStore(subscribe, isSystemDark)
  const dark = theme === null ? systemDark : theme === 'dark'

  useLayoutEffect(() => {
    const root = document.documentElement
    // Cut color transitions for one frame so links don't animate through
    // unreadable mid-tones while --paper flips (especially dark → light).
    root.classList.add('theme-switching')

    if (theme) root.setAttribute('data-theme', theme)
    else root.removeAttribute('data-theme')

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
  }, [theme])

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === 'theme' || event.key === null)
        setTheme(parseTheme(event.newValue))
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return
    // Sound on finger-down. The theme still switches on click, so a press
    // that turns into a scroll does not flip the theme.
    soundedFromPointer.current = true
    playThemeToggleSound(!dark)
    window.setTimeout(() => {
      soundedFromPointer.current = false
    }, 2000)
  }

  function toggle() {
    const next = dark ? 'light' : 'dark'
    const play = !soundedFromPointer.current
    soundedFromPointer.current = false
    setTheme(next)
    try {
      localStorage.setItem('theme', next)
    } catch {
      // The switch still works for this visit if storage is unavailable.
    }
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
      <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        {dark ? (
          // Area centroid shares the sun's center, so the mark does not jump.
          <path d="M12.46 2.11a8 8 0 1 0 9.3 11.55A7.8 7.8 0 0 1 12.46 2.11Z" />
        ) : (
          <>
            <circle cx="12" cy="12" r="4" />
            <path
              d="M12 3v2m0 14v2M3 12h2m14 0h2M5.64 5.64l1.42 1.42m9.88 9.88 1.42 1.42M5.64 18.36l1.42-1.42m9.88-9.88 1.42-1.42"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </>
        )}
      </svg>
    </button>
  )
}
