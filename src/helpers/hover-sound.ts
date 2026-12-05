const HOVER_COOLDOWN_MS = 40

let context: AudioContext | null = null
let lastHoverAt = 0
let unlocked = false

function getContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  if (!AudioCtx) return null
  context ??= new AudioCtx()
  return context
}

function unlock() {
  const audio = getContext()
  if (!audio) return
  if (audio.state === 'suspended') {
    void audio.resume()
  }
  if (audio.state === 'running') {
    unlocked = true
  }
}

function onFirstGesture() {
  unlock()
  if (unlocked) {
    window.removeEventListener('pointerdown', onFirstGesture, true)
    window.removeEventListener('keydown', onFirstGesture, true)
  }
}

export function armHoverSound() {
  if (typeof window === 'undefined') return
  window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true })
  window.addEventListener('keydown', onFirstGesture, { capture: true, passive: true })
}

function playTone({
  type,
  fromHz,
  toHz,
  duration,
  peakGain,
  attack = 0.004,
}: {
  type: OscillatorType
  fromHz: number
  toHz: number
  duration: number
  peakGain: number
  attack?: number
}) {
  const audio = getContext()
  if (!audio) return
  if (audio.state === 'suspended') {
    void audio.resume()
  }
  if (audio.state !== 'running') return

  const start = audio.currentTime + 0.005
  const osc = audio.createOscillator()
  const gain = audio.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(fromHz, start)
  osc.frequency.exponentialRampToValueAtTime(toHz, start + duration)
  gain.gain.setValueAtTime(1e-4, start)
  gain.gain.exponentialRampToValueAtTime(peakGain, start + attack)
  gain.gain.exponentialRampToValueAtTime(1e-4, start + duration)
  osc.connect(gain)
  gain.connect(audio.destination)
  osc.start(start)
  osc.stop(start + duration + 0.02)
  osc.onended = () => {
    osc.disconnect()
    gain.disconnect()
  }
}

/** Short rising chirp, same envelope as anirudh.info row/hover links. */
export function playHoverSound() {
  if (typeof window === 'undefined') return
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return

  const now = performance.now()
  if (now - lastHoverAt < HOVER_COOLDOWN_MS) return
  lastHoverAt = now

  playTone({
    type: 'sine',
    fromHz: 1180,
    toHz: 1480,
    duration: 0.045,
    peakGain: 0.045,
  })
}

/**
 * Soft two-step flip for the theme switch — lower triangle, not the link chirp.
 * Falls when entering dark, rises when entering light.
 */
export function playThemeToggleSound(toDark: boolean) {
  if (typeof window === 'undefined') return

  const audio = getContext()
  if (!audio) return
  if (audio.state === 'suspended') {
    void audio.resume()
  }
  if (audio.state !== 'running') return

  const start = audio.currentTime + 0.005
  const step = 0.055
  const first = toDark ? 520 : 380
  const second = toDark ? 360 : 560

  const playStep = (fromHz: number, toHz: number, at: number) => {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(fromHz, at)
    osc.frequency.exponentialRampToValueAtTime(toHz, at + step)
    gain.gain.setValueAtTime(1e-4, at)
    gain.gain.exponentialRampToValueAtTime(0.055, at + 0.006)
    gain.gain.exponentialRampToValueAtTime(1e-4, at + step)
    osc.connect(gain)
    gain.connect(audio.destination)
    osc.start(at)
    osc.stop(at + step + 0.03)
    osc.onended = () => {
      osc.disconnect()
      gain.disconnect()
    }
  }

  playStep(first, (first + second) / 2, start)
  playStep((first + second) / 2, second, start + step * 0.85)
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext
  }
}
