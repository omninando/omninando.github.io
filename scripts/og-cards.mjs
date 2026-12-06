// Open Graph cards in the site's dark style: "sentence" for home (Rauno
// Freiberg's card), "corner" for everything else (Anton Stallbörger's).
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

const families = {
  sans: {
    name: 'Public Sans',
    regular: 'PublicSans-Regular.ttf',
    emphasis: 'PublicSans-SemiBold.ttf',
    emphasisWeight: 600,
  },
  mono: {
    name: 'Space Mono',
    regular: 'SpaceMono-Regular.ttf',
    emphasis: 'SpaceMono-Bold.ttf',
    emphasisWeight: 700,
  },
}

const fontCache = new Map()

function font(file) {
  if (!fontCache.has(file))
    fontCache.set(file, openSync(path.join(fontsDir, file)))
  return fontCache.get(file)
}

function measure(file, content, size) {
  const face = font(file)
  return (face.layout(content).advanceWidth / face.unitsPerEm) * size
}

function wrap(file, content, size, maxWidth) {
  const lines = []
  let current = ''
  for (const word of content.split(/\s+/)) {
    const next = current ? `${current} ${word}` : word
    if (measure(file, next, size) <= maxWidth) {
      current = next
    } else {
      if (current) lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines.length ? lines : ['']
}

function escapeText(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function text({
  x,
  y,
  size,
  weight = 400,
  fill = INK,
  family,
  content,
  anchor,
}) {
  const align = anchor ? ` text-anchor="${anchor}"` : ''
  return `<text xml:space="preserve" x="${x}" y="${y}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}"${align}>${escapeText(content)}</text>`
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

const SANS = families.sans

const line = (content, x, y, size, opts = {}) =>
  text({ x, y, size, family: SANS.name, content, ...opts })

// Sentence: Rauno Freiberg's card. One sentence in six large lines, every
// other line indented, over a big white mark on the right. Where a line
// crosses the mark it turns paper-colored, so it stays legible on both.
function sentence(entry) {
  const size = 70
  const lh = 87
  const shapeW = 628
  const shapeH = shapeW * MARK_RATIO
  const shape = markPath(1176 - shapeW, H / 2 - shapeH / 2, shapeH)
  const lines = entry.card.lines.map((s, i) => ({
    s,
    x: i % 2 ? 190 : 56,
    y: 123 + i * lh,
  }))
  const draw = (fill) =>
    lines.map(({ s, x, y }) => line(s, x, y, size, { fill })).join('\n    ')
  return `<defs><clipPath id="shape"><path d="${shape}"/></clipPath></defs>
  <path d="${shape}" fill="${INK}"/>
  <path d="M586 315H610M598 303V327" stroke="${MUTED}" stroke-width="1.2"/>
  <g>
    ${draw(INK)}
  </g>
  <g clip-path="url(#shape)">
    ${draw(PAPER)}
  </g>`
}

// Corner: Anton Stallbörger's card. A bold title over a muted line in the
// top-left corner, the mark top-right, the rest of the card empty.
function corner(entry) {
  const { title, sub } = entry.card
  const size = 37
  const lh = 55
  const x = 52
  const markW = 104
  const markX = 1136 - markW
  const titleLines = wrap(SANS.emphasis, title, size, markX - 64 - x)
  const first = 55 + Math.round(size * 0.74)
  return [
    ...titleLines.map((s, i) =>
      line(s, x, first + i * lh, size, { weight: SANS.emphasisWeight })
    ),
    line(sub, x, first + titleLines.length * lh, size, { fill: MUTED }),
    `<path d="${markPath(markX, 52, markW * MARK_RATIO)}" fill="${INK}"/>`,
  ].join('\n  ')
}

export function cardSvg(entry) {
  return svgDoc(
    entry.card.layout === 'sentence' ? sentence(entry) : corner(entry)
  )
}
