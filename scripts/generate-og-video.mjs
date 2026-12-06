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
const easeOut = (v) => 1 - (1 - v) ** 3
const easeInOut = (v) => (v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2)

// Starts and ends on the settled card (the og:image): the trail ripples,
// slides into the mark and fans back out.
function frameState(t) {
  const collapse = span(t, 1.9, 2.5)
  const fan = span(t, 2.75, 3.85)
  const hold = span(t, 0, 1.9)
  const ripple = t < 1.9 ? Math.sin(Math.PI * hold) * 7 : 0
  return {
    spread: (k) => {
      if (t < 2.75)
        return 1 - easeInOut(clamp(collapse * 1.4 - (ECHO_COUNT - k) * 0.03))
      return easeOut(clamp((fan - (k - 1) * 0.045 * 0.9) / 0.65))
    },
    lift: (k) => Math.sin(hold * 1.5 * Math.PI * 2 - k * 0.7) * ripple,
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
