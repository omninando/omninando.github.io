// Open Graph cards in the site's dark style: Lahesh Samarapperuma's card for
// home, Nicolas Solerieu's for everything else.
import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import { fileURLToPath } from 'node:url'
import { openSync } from 'fontkit'
import { OG_HEIGHT, OG_WIDTH } from './og-pages.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const fontsDir = path.join(root, 'scripts/fonts')

// librsvg ignores @font-face, so hand fontconfig the repo's fonts before the
// first render; otherwise CI falls back to whatever the runner has.
const fontConfig = path.join(os.tmpdir(), 'omninando-og-fonts.conf')
fs.writeFileSync(
  fontConfig,
  `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>${fontsDir}</dir><include ignore_missing="yes">/etc/fonts/fonts.conf</include><cachedir>${path.join(os.tmpdir(), 'omninando-og-fontcache')}</cachedir></fontconfig>`
)
process.env.FONTCONFIG_FILE = fontConfig

const W = OG_WIDTH
const H = OG_HEIGHT

// Dark theme, matching src/index.css. Colors are the CSS alphas flattened
// onto paper so the PNG matches the site without relying on blend.
export const PAPER = '#141414' // --paper, rgb(20, 20, 20)
const INK = '#e8e8e8' // --text-on-dark, white at 90%
const MUTED = '#8a8a8a' // --title-on-dark, white at 50%

const FAMILY = 'Public Sans'
const face = openSync(path.join(fontsDir, 'PublicSans-Regular.ttf'))

function measure(content, size) {
  return (face.layout(content).advanceWidth / face.unitsPerEm) * size
}

function escapeText(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function text(content, x, y, size, fill = INK, tracking = 0) {
  const spacing = tracking
    ? ` letter-spacing="${(tracking * size).toFixed(2)}"`
    : ''
  return `<text xml:space="preserve" x="${x}" y="${y}" font-family="${FAMILY}" font-size="${size}" fill="${fill}"${spacing}>${escapeText(content)}</text>`
}

export function svgDoc(body) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${W}" height="${H}" fill="${PAPER}"/>
  ${body}
</svg>`
}

/* Mark -------------------------------------------------------------- */

// favicon.svg's 48 × 37.9 stadium, redrawn with continuous-curvature
// corners: each quarter eases from the flat into the end cap along a
// clothoid (curvature ramps linearly from zero), then follows the cap's arc.
const MARK_W = 48
const MARK_H = 37.9
export const MARK_RATIO = MARK_H / MARK_W

const markQuarter = (() => {
  const hw = MARK_W / 2
  const hh = MARK_H / 2
  const trace = (k, ramp, steps) => {
    const points = [[0, 0]]
    let x = 0
    let y = 0
    const ds1 = ramp / steps
    for (let i = 0; i < steps; i += 1) {
      const s = (i + 0.5) * ds1
      const turn = (k * s * s) / (2 * ramp)
      x += Math.cos(turn) * ds1
      y += Math.sin(turn) * ds1
      points.push([x, y])
    }
    const start = (k * ramp) / 2
    const ds2 = (Math.PI / 2 - start) / k / steps
    for (let i = 0; i < steps; i += 1) {
      const turn = start + k * (i + 0.5) * ds2
      x += Math.cos(turn) * ds2
      y += Math.sin(turn) * ds2
      points.push([x, y])
    }
    return { x, y, points }
  }
  // The longest ramp that still fits: it starts at the top's midpoint.
  const solveK = (ramp) => {
    let lo = 1e-4
    let hi = Math.PI / ramp
    for (let i = 0; i < 50; i += 1) {
      const k = (lo + hi) / 2
      if (trace(k, ramp, 400).y > hh) lo = k
      else hi = k
    }
    return (lo + hi) / 2
  }
  let lo = 1
  let hi = 20
  for (let i = 0; i < 40; i += 1) {
    const ramp = (lo + hi) / 2
    if (trace(solveK(ramp), ramp, 400).x < hw) lo = ramp
    else hi = ramp
  }
  const ramp = (lo + hi) / 2
  const { points } = trace(solveK(ramp), ramp, 48)
  // Pin the far end to the exact half extents.
  const [ex, ey] = points.at(-1)
  return points.map(([x, y]) => [(x * hw) / ex, (y * hh) / ey])
})()

const markOutline = (() => {
  const hw = MARK_W / 2
  const q = markQuarter.map(([x, y]) => [hw + x, y])
  const br = q
    .slice(0, -1)
    .reverse()
    .map(([x, y]) => [x, MARK_H - y])
  const bl = q.slice(1).map(([x, y]) => [MARK_W - x, MARK_H - y])
  const tl = q
    .slice(1, -1)
    .reverse()
    .map(([x, y]) => [MARK_W - x, y])
  return [...q, ...br, ...bl, ...tl]
})()

export function markPath(x, y, h) {
  const s = h / MARK_H
  return (
    markOutline
      .map(
        ([px, py], i) =>
          `${i ? 'L' : 'M'}${(x + px * s).toFixed(2)} ${(y + py * s).toFixed(2)}`
      )
      .join('') + 'Z'
  )
}

/* Cards ------------------------------------------------------------- */

// Lahesh Samarapperuma's card, for home: the mark top-left, the first name as
// large as fits at the bottom left, and a small two-line tagline bottom right.
function display(entry) {
  const { name, tagline } = entry.card
  const right = 1154
  const tagSize = 30
  const tagX =
    right - Math.max(...tagline.map((line) => measure(line, tagSize)))
  // Tightened like display type; Lahesh sets a condensed serif.
  const tracking = -0.03
  const perSize = measure(name, 1) + tracking * (name.length - 1)
  const nameSize = Math.floor(((tagX - 40 - 47) / perSize) * 10) / 10
  const markW = 104
  return [
    `<path d="${markPath(50, 50 + (120 - markW * MARK_RATIO) / 2, markW * MARK_RATIO)}" fill="${INK}"/>`,
    text(name, 47, 584, nameSize, INK, tracking),
    ...tagline.map((line, i) =>
      text(line, tagX, 573 - (tagline.length - 1 - i) * 39, tagSize)
    ),
  ].join('\n  ')
}

// Nicolas Solerieu's card (slrncl.com), for every other page: an empty
// field, with only the handle and one muted line top-left and a small mark
// top-right.
function header(entry) {
  const size = 23
  const x = 41
  const y = 65
  const handle = '@omninando'
  const markH = 30
  return [
    text(handle, x, y, size),
    text(entry.card.text, x + measure(handle, size) + 41, y, size, MUTED),
    `<path d="${markPath(1159 - markH / MARK_RATIO, 56 - markH / 2, markH)}" fill="${INK}"/>`,
  ].join('\n  ')
}

export function cardSvg(entry) {
  return svgDoc(
    entry.card.layout === 'display' ? display(entry) : header(entry)
  )
}
