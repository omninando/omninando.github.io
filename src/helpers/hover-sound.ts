const HOVER_COOLDOWN_MS = 40

let context: AudioContext | null = null
let lastHoverAt = 0
let armed = false
let hoverResumeTried = false
// A touch press only counts as a user gesture from pointerup/touchend/click
// (Chrome's activation rules; iOS unlocks on touchend). A chirp asked for on
// the first pointerdown waits here for that moment instead of being parked in
// a locked timeline that no later gesture resumes.
let pending: { play: () => void; at: number } | null = null
const PENDING_MAX_MS = 1500

function getContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  if (!AudioCtx) return null
  if (!context || context.state === 'closed') {
    // Smallest buffer the browser will allow, so the chirp is not queued
    // behind a playback-sized output delay.
    try {
      context = new AudioCtx({ latencyHint: 'interactive' })
    } catch {
      context = new AudioCtx()
    }
  }
  return context
}

/**
 * A 10ms near-silent blip started inside the gesture. iOS will not play later
 * sounds until something has actually started; this is not a long ramp, and
 * nothing waits for it to finish.
 */
function prime(audio: AudioContext) {
  try {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    gain.gain.value = 0.0001
    osc.connect(gain)
    gain.connect(audio.destination)
    const at = audio.currentTime
    osc.start(at)
    osc.stop(at + 0.01)
    osc.onended = () => {
      osc.disconnect()
      gain.disconnect()
    }
  } catch {
    // Unlock is best-effort. The tap still goes through.
  }
}

function wake(audio: AudioContext) {
  if (audio.state === 'running') return
  // resume() settles off the gesture. Waiting on it — or bailing while the
  // context is still suspended — is what makes the chirp land late.
  void audio.resume()
  prime(audio)
}

function onGesture() {
  const audio = getContext()
  if (!audio) return
  wake(audio)
}

function onActivation() {
  const audio = getContext()
  if (!audio) return
  wake(audio)
  const queued = pending
  pending = null
  if (queued && performance.now() - queued.at < PENDING_MAX_MS) queued.play()
}

function onCancel() {
  pending = null
}

/** True when a note scheduled now would start with the press, not later. */
function startsNow(audio: AudioContext) {
  wake(audio)
  return audio.state === 'running'
}

export function armHoverSound() {
  if (typeof window === 'undefined' || armed) return
  armed = true
  const options = { capture: true, passive: true } as const
  window.addEventListener('pointerdown', onGesture, options)
  window.addEventListener('touchstart', onGesture, options)
  window.addEventListener('keydown', onGesture, options)
  window.addEventListener('pointerup', onActivation, options)
  window.addEventListener('touchend', onActivation, options)
  window.addEventListener('click', onActivation, options)
  window.addEventListener('pointercancel', onCancel, options)
  window.addEventListener('touchcancel', onCancel, options)
}

function autoplayAllowed() {
  return navigator.getAutoplayPolicy?.('audiocontext') !== 'disallowed'
}

function canPlay(audio: AudioContext, force: boolean) {
  if (force || audio.state === 'running') return true
  // Hover before any gesture must not schedule into a suspended timeline.
  // Those notes pile up at time zero and all play late, when audio finally starts.
  return navigator.userActivation?.isActive === true
}

function playTone({
  type,
  fromHz,
  toHz,
  duration,
  peakGain,
  attack = 0.004,
  force = false,
}: {
  type: OscillatorType
  fromHz: number
  toHz: number
  duration: number
  peakGain: number
  attack?: number
  force?: boolean
}) {
  const audio = getContext()
  if (!audio || !canPlay(audio, force)) return
  wake(audio)

  try {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = type
    osc.connect(gain)
    gain.connect(audio.destination)
    // Read the clock after the graph exists. The first read on a just-started
    // context is still 0 while the playhead is already a quantum ahead, and an
    // exponential ramp from that stale time turns into a long stall.
    const start = audio.currentTime + 0.005
    osc.frequency.setValueAtTime(fromHz, start)
    osc.frequency.exponentialRampToValueAtTime(toHz, start + duration)
    gain.gain.setValueAtTime(1e-4, start)
    gain.gain.exponentialRampToValueAtTime(peakGain, start + attack)
    gain.gain.exponentialRampToValueAtTime(1e-4, start + duration)
    osc.start(start)
    osc.stop(start + duration + 0.02)
    osc.onended = () => {
      osc.disconnect()
      gain.disconnect()
    }
  } catch {
    // A scheduling failure must not block navigation or the theme switch.
  }
}

/**
 * Short rising chirp, same envelope as anirudh.info row/hover links.
 * `fromTouch` schedules during the press itself. Callers must not await it.
 */
export function playHoverSound(fromTouch = false) {
  if (typeof window === 'undefined') return
  // A bare hover can't unlock audio, but the browser may already allow it:
  // Chrome carries the click that navigated here from a same-origin page, and
  // a site can be allowed to autoplay. Constructing the context (and, since
  // WebKit always starts suspended, one resume()) is the only way to ask.
  // Nothing is scheduled into a suspended context; a refused one waits for the
  // next pointerdown, click or keydown.
  if (!fromTouch && navigator.userActivation?.isActive !== true) {
    const audio = context ?? (autoplayAllowed() ? getContext() : null)
    if (!audio) return
    if (audio.state !== 'running') {
      if (!hoverResumeTried) {
        hoverResumeTried = true
        const askedAt = performance.now()
        audio
          .resume()
          .then(() => {
            if (performance.now() - askedAt < 150) playHoverSound()
          })
          .catch(() => {})
      }
      return
    }
  }

  const now = performance.now()
  if (now - lastHoverAt < HOVER_COOLDOWN_MS) return
  lastHoverAt = now

  const chirp = () =>
    playTone({
      type: 'sine',
      fromHz: 1180,
      toHz: 1480,
      duration: 0.045,
      peakGain: 0.045,
      force: fromTouch,
    })

  if (fromTouch) {
    const audio = getContext()
    if (!audio) return
    if (!startsNow(audio)) {
      pending = { play: chirp, at: now }
      return
    }
  }
  chirp()
}

/**
 * Soft two-step flip for the theme switch — lower triangle, not the link chirp.
 * Falls when entering dark, rises when entering light.
 * Starts on the gesture even if the context is still suspended.
 * With `onlyIfRunning`, returns false without playing when the context is not
 * running yet, so the caller can play it on click instead.
 */
export function playThemeToggleSound(toDark: boolean, onlyIfRunning = false) {
  if (typeof window === 'undefined') return false

  const audio = getContext()
  if (!audio) return false
  if (!startsNow(audio) && onlyIfRunning) return false

  try {
    const step = 0.055
    const first = toDark ? 520 : 380
    const second = toDark ? 360 : 560
    const nodes = [first, second].map(() => {
      const osc = audio.createOscillator()
      const gain = audio.createGain()
      osc.type = 'triangle'
      osc.connect(gain)
      gain.connect(audio.destination)
      return { osc, gain }
    })
    // After the nodes are connected, so the steps are not parked on a stale
    // currentTime of 0.
    const start = audio.currentTime + 0.005
    const playStep = (
      node: { osc: OscillatorNode; gain: GainNode },
      fromHz: number,
      toHz: number,
      at: number
    ) => {
      node.osc.frequency.setValueAtTime(fromHz, at)
      node.osc.frequency.exponentialRampToValueAtTime(toHz, at + step)
      node.gain.gain.setValueAtTime(1e-4, at)
      node.gain.gain.exponentialRampToValueAtTime(0.055, at + 0.006)
      node.gain.gain.exponentialRampToValueAtTime(1e-4, at + step)
      node.osc.start(at)
      node.osc.stop(at + step + 0.03)
      node.osc.onended = () => {
        node.osc.disconnect()
        node.gain.disconnect()
      }
    }

    playStep(nodes[0], first, (first + second) / 2, start)
    playStep(nodes[1], (first + second) / 2, second, start + step * 0.85)
  } catch {
    // The switch still happens if audio scheduling throws.
  }
  return true
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext
  }
  interface Navigator {
    // Firefox only so far.
    getAutoplayPolicy?: (type: 'audiocontext') => 'allowed' | 'allowed-muted' | 'disallowed'
  }
}
