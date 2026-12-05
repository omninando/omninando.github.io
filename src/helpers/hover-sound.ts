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

/** Short rising chirp, same envelope as anirudh.info row/hover links. */
export function playHoverSound() {
  if (typeof window === 'undefined') return
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return

  const now = performance.now()
  if (now - lastHoverAt < HOVER_COOLDOWN_MS) return

  const audio = getContext()
  if (!audio) return
  if (audio.state === 'suspended') {
    void audio.resume()
  }
  if (audio.state !== 'running') return

  lastHoverAt = now
  const start = audio.currentTime + 0.005
  const duration = 0.045
  const osc = audio.createOscillator()
  const gain = audio.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(1180, start)
  osc.frequency.exponentialRampToValueAtTime(1480, start + duration)
  gain.gain.setValueAtTime(1e-4, start)
  gain.gain.exponentialRampToValueAtTime(0.045, start + 0.004)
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

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext
  }
}
