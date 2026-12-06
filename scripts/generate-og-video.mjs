// Home's og:video: the echo card as a 5s loop, written to public/og/ at
// HOME_VIDEO. Not part of the build; rerun after changing the card, and bump
// HOME_VIDEO's version. Needs ffmpeg with libx264 on PATH.
// node scripts/generate-og-video.mjs [--poster=file.png]
import { execFileSync } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ECHO_COUNT, echoBand, echoTrail, svgDoc } from './og-cards.mjs'
import { HOME_VIDEO, socialPages } from './og-pages.mjs'
import { rasterize } from './generate-og.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const FPS = 30
const SECONDS = 5

const clamp = (v) => Math.min(1, Math.max(0, v))
const span = (t, from, to) => clamp((t - from) / (to - from))

// CSS cubic-bezier(x1, y1, x2, y2), solved for y at progress x.
function cubicBezier(x1, y1, x2, y2) {
  const at = (a, b, s) =>
    3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3
  return (x) => {
    let lo = 0
    let hi = 1
    for (let i = 0; i < 40; i += 1) {
      const mid = (lo + hi) / 2
      if (at(x1, x2, mid) < x) lo = mid
      else hi = mid
    }
    return at(y1, y2, (lo + hi) / 2)
  }
}
// Both start and end at rest, so no copy ever jumps between speeds.
const gather = cubicBezier(0.6, 0, 0.4, 1)
const release = cubicBezier(0.45, 0, 0.2, 1)

const RIPPLE_END = 2.1
const GATHER = [1.4, 2.5]
const RELEASE = [2.85, SECONDS]
const STAGGER = 0.05

// One continuous cycle with no idle hold: the trail ripples, gathers into the
// mark while the ripple dies away, then fans out and glides to rest exactly
// at the loop point, where the next ripple grows from zero. Frame 0 is the
// settled card (the og:image).
function frameState(t) {
  const swell = Math.sin(Math.PI * span(t, 0, RIPPLE_END)) ** 2 * 8
  const window = ([from, to], k, order) => {
    const lag = order * STAGGER
    return span(t, from + lag, to - (ECHO_COUNT - 1) * STAGGER + lag)
  }
  return {
    spread: (k) =>
      t < RELEASE[0]
        ? 1 - gather(window(GATHER, k, ECHO_COUNT - k))
        : release(window(RELEASE, k, k - 1)),
    lift: (k) => Math.sin(t * 2.6 * Math.PI - k * 0.7) * swell,
  }
}

async function main() {
  const poster = process.argv.find((a) => a.startsWith('--poster='))?.slice(9)
  const home = socialPages().home
  const frames = await fs.mkdtemp(path.join(os.tmpdir(), 'og-video-'))
  for (let i = 0; i < FPS * SECONDS; i += 1) {
    const svg = svgDoc(`${echoTrail(frameState(i / FPS))}\n  ${echoBand(home)}`)
    await rasterize(svg)
      .png()
      .toFile(path.join(frames, `f${String(i).padStart(3, '0')}.png`))
  }

  const mp4 = path.join(root, 'public', HOME_VIDEO)
  execFileSync('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-framerate',
    String(FPS),
    '-i',
    path.join(frames, 'f%03d.png'),
    '-c:v',
    'libx264',
    '-profile:v',
    'high',
    '-pix_fmt',
    'yuv420p',
    '-preset',
    'veryslow',
    '-tune',
    'animation',
    '-crf',
    '22',
    '-movflags',
    '+faststart',
    '-an',
    mp4,
  ])
  if (poster)
    await fs.copyFile(path.join(frames, 'f000.png'), path.resolve(poster))
  await fs.rm(frames, { recursive: true, force: true })
  console.log(`Home og:video written to ${path.relative(root, mp4)}.`)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
