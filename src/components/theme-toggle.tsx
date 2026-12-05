import {
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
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

  function toggle() {
    const next = dark ? 'light' : 'dark'
    playThemeToggleSound(next === 'dark')
    setTheme(next)
    try {
      localStorage.setItem('theme', next)
    } catch {
      // The switch still works for this visit if storage is unavailable.
    }
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      role="switch"
      aria-label="Dark mode"
      aria-checked={dark}
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={toggle}
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        {dark ? (
          // Shifted so the crescent's filled weight sits on the focus ring's center.
          <path d="M12.49 2.13a8 8 0 1 0 9.3 11.55A7.8 7.8 0 0 1 12.49 2.13Z" />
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
