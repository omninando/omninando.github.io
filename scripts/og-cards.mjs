// Open Graph cards in the site's dark style: "echo" for home (and its
// og:video), "columns" for everything else. Shared by generate-og.mjs and
// generate-og-video.mjs.
import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import { fileURLToPath } from 'node:url'
import { openSync } from 'fontkit'
import { buildMarkGeometry, resolveOptions } from '@highlighters/core/path'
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
const PAD = 80

// Dark theme, matching src/index.css and the chalk highlighter in
// src/helpers/marker-options.ts. Type colors are the CSS alphas flattened
// onto paper so the PNG matches the site without relying on blend.
export const PAPER = '#141414' // --paper, rgb(20, 20, 20)
const INK = '#e8e8e8' // --text-on-dark, white at 90%
const MUTED = '#8a8a8a' // --title-on-dark, white at 50%
const RULE = 'stroke="#fff" stroke-opacity="0.2" stroke-width="1"'
const MARK = '#d8d0c2'
const MARK_OPACITY = 0.28
// Body line box the site's chisel marker is tuned for.
const BODY_LINE = 20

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

// A wrap that splits two lines evenly instead of leaving an orphan.
function lines(file, content, size, maxWidth) {
  const wrapped = wrap(file, content, size, maxWidth)
  return wrapped.length === 2 ? balance(file, content, size) : wrapped
}

// Two lines of near-equal width.
function balance(file, content, size) {
  const words = content.split(' ')
  let best = [content]
  let bestW = measure(file, content, size)
  for (let i = 1; i < words.length; i += 1) {
    const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
    const w = Math.max(...pair.map((line) => measure(file, line, size)))
    if (w < bestW) {
      bestW = w
      best = pair
    }
  }
  return best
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

/* Chalk marker ------------------------------------------------------ */

function markerOptions(lineHeight) {
  const scale = lineHeight / BODY_LINE
  return resolveOptions({
    renderer: 'svg',
    paper: { absorbency: 0.45 },
    markType: 'highlight',
    color: MARK,
    opacity: MARK_OPACITY,
    blendMode: 'normal',
    tip: {
      type: 'chisel',
      width: 17 * scale,
      thickness: 13 * scale,
      angle: -10,
      overshoot: 3 * scale,
      overshootJitter: 2 * scale,
      angleJitter: 6,
    },
    ink: {
      flow: 0.85,
      viscosity: 0.3,
      feathering: 0.62,
      streakiness: 0.48,
      dryout: 0.12,
      startEndBuildup: 0.26,
      flowFade: 0.4,
    },
    edge: {
      waviness: 1.7 * scale,
      frequency: 11 * scale,
      roughness: 0.9,
      cap: 'round',
      radius: 3.5 * scale,
    },
    seed: 29,
  })
}

function markerSeed(content) {
  let hash = 29
  for (const char of content)
    hash = (Math.imul(hash, 33) + char.charCodeAt(0)) >>> 0
  return hash
}

function chalk(file, content, size, x, baseline) {
  const face = font(file)
  const upem = face.unitsPerEm
  const cap = ((face.capHeight || face.ascent * 0.72) / upem) * size
  const descent = Math.abs((face.descent / upem) * size)
  const padTop = size * 0.06
  const padBottom = Math.max(size * 0.08, descent * 0.35)
  const seed = markerSeed(content)
  const line = {
    left: x,
    top: baseline - cap - padTop,
    width: measure(file, content, size),
    height: cap + padTop + padBottom,
    seed,
    isFirst: true,
    isLast: true,
  }
  const geo = buildMarkGeometry(line, markerOptions(line.height), seed)
  const d = geo.clipPath.replace(/^path\("/, '').replace(/"\)$/, '')
  const flowGain = 1 + 0.35 * (0.85 - 0.3)
  const alpha = Math.min(
    1,
    MARK_OPACITY * 0.805 * flowGain * (geo.pool.layerScale ?? 1)
  )
  return `<g transform="translate(${geo.box.x.toFixed(2)} ${geo.box.y.toFixed(2)})" opacity="${alpha.toFixed(3)}"><path d="${d}" fill="${MARK}"/></g>`
}

// Lines of text, with the chalk marker behind one phrase.
function markedLines({ lines, size, x, y, lh, spec, fill = INK, phrase }) {
  const out = []
  lines.forEach((line, i) => {
    const baseline = y + i * lh
    const at = phrase ? line.indexOf(phrase) : -1
    if (at !== -1) {
      const px = x + measure(spec.regular, line.slice(0, at), size)
      out.push(chalk(spec.regular, phrase, size, px, baseline))
    }
    out.push(
      text({ x, y: baseline, size, fill, family: spec.name, content: line })
    )
  })
  return out.join('\n  ')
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

function facts(entry) {
  const card = entry.card
  const i = card.title.indexOf(':')
  const main = i === -1 ? card.title : card.title.slice(0, i)
  const rest = i === -1 ? card.dek || '' : card.title.slice(i + 1).trim()
  return { card, main, rest, spec: families[card.font || 'sans'] }
}

// Echo: GitHub Universe's layout — a trail of grey copies of the mark in an
// open field, a rule, and a band with the name and meta.
export const BAND_TOP = 452
export const ECHO_COUNT = 9

function echoGrey(i) {
  const a = 0.07 + (0.6 - 0.07) * (i / (ECHO_COUNT - 1))
  const v = Math.round(20 + (255 - 20) * a)
  return `rgb(${v}, ${v}, ${v})`
}

// `spread(k)` 0 → echo k tucked behind the mark, 1 → in place; `lift(k)`
// moves it up or down.
export function echoTrail({ spread = () => 1, lift = () => 0 } = {}) {
  const n = ECHO_COUNT + 1
  const last = { x: 690, h: 330 }
  const bottom = BAND_TOP + 60
  const step = 94
  const shapes = []
  for (let i = 0; i < n; i += 1) {
    const isInk = i === n - 1
    const k = n - 1 - i
    const h = last.h * (0.62 + 0.38 * (i / (n - 1)))
    const tucked = last.x + (last.h - h) / MARK_RATIO / 2
    const full = last.x - k * step
    const x = isInk ? last.x : tucked + (full - tucked) * spread(k)
    const y = bottom - h + (isInk ? 0 : lift(k))
    shapes.push(
      `<path d="${markPath(x, y, h)}" fill="${isInk ? INK : echoGrey(i)}"/>`
    )
  }
  return `${shapes.join('\n  ')}
  <rect y="${BAND_TOP}" width="${W}" height="${H - BAND_TOP}" fill="${PAPER}"/>`
}

export function echoBand(entry) {
  const { card } = facts(entry)
  const spec = families.sans
  const mid = BAND_TOP + (H - BAND_TOP) / 2
  const size = 44
  const markH = size * 1.05
  const nameX = PAD + markH / MARK_RATIO + 18
  const baseline = mid + size * 0.36
  return `<line x1="0" y1="${BAND_TOP}" x2="${W}" y2="${BAND_TOP}" ${RULE}/>
  <path d="${markPath(PAD, mid - markH / 2, markH)}" fill="${INK}"/>
  ${text({ x: nameX, y: baseline, size, weight: 600, family: spec.name, content: card.title })}
  ${card.meta.map((line, i) => text({ x: W - PAD, y: mid - 6 + i * 32, size: 24, fill: MUTED, family: spec.name, content: line, anchor: 'end' })).join('\n  ')}`
}

// Columns: Shiori's layout with Graphical's marked sentence — the mark top
// left, the label and the sentence side by side at the foot.
function columns(entry) {
  const { card, main, rest, spec } = facts(entry)
  const size = 36
  const lh = 50
  const colX = 420
  const colW = W - PAD - colX
  const blocks = []
  if (card.items) {
    blocks.push({
      lines: card.items.flatMap((item) => wrap(spec.regular, item, size, colW)),
    })
  } else {
    const title = lines(spec.regular, main, size, colW)
    blocks.push({ lines: title, phrase: title[0] })
    if (rest)
      blocks.push({ lines: lines(spec.regular, rest, size, colW), fill: MUTED })
  }
  const count = blocks.reduce((sum, block) => sum + block.lines.length, 0)
  const first = H - 96 - (count - 1) * lh
  const parts = [
    `<path d="${markPath(PAD, PAD, 64)}" fill="${INK}"/>`,
    text({
      x: W - PAD,
      y: PAD + 40,
      size: 22,
      fill: MUTED,
      family: spec.name,
      content: 'omninando.com',
      anchor: 'end',
    }),
  ]
  let y = first
  for (const block of blocks) {
    parts.push(markedLines({ ...block, size, x: colX, y, lh, spec }))
    y += block.lines.length * lh
  }
  parts.push(
    text({
      x: PAD,
      y: first,
      size,
      weight: spec.emphasisWeight,
      family: spec.name,
      content: card.label,
    })
  )
  if (card.sublabel) {
    parts.push(
      text({
        x: PAD,
        y: first + 40,
        size: 24,
        fill: MUTED,
        family: spec.name,
        content: card.sublabel,
      })
    )
  }
  return parts.join('\n  ')
}

export function cardSvg(entry) {
  return svgDoc(
    entry.card.layout === 'echo'
      ? `${echoTrail()}\n  ${echoBand(entry)}`
      : columns(entry)
  )
}
