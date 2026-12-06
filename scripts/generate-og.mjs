import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { openSync } from 'fontkit'
import { buildMarkGeometry, resolveOptions } from '@highlighters/core/path'
import sharp from 'sharp'
import { OG_HEIGHT, OG_WIDTH, socialPages } from './og-pages.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const fontsDir = path.join(root, 'scripts/fonts')
const outDir = path.join(root, 'public/og')

// Dark theme, matching src/index.css and the chalk highlighter in
// src/helpers/marker-options.ts. Type colors are the CSS alphas flattened
// onto paper so the PNG matches the site without relying on blend.
const PAPER = '#141414' // --paper, rgb(20, 20, 20)
const INK = '#e8e8e8' // --text-on-dark, white at 90%
const MUTED = '#8a8a8a' // --title-on-dark, white at 50%
const MARK = '#d8d0c2'
const MARK_OPACITY = 0.28
// Body line box the site's chisel marker is tuned for.
const BODY_LINE = 20

const families = {
  sans: {
    name: 'Public Sans',
    regular: 'PublicSans-Regular.ttf',
    emphasis: 'PublicSans-SemiBold.ttf',
    regularWeight: 400,
    emphasisWeight: 600,
  },
  mono: {
    name: 'Space Mono',
    regular: 'SpaceMono-Regular.ttf',
    emphasis: 'SpaceMono-Bold.ttf',
    regularWeight: 400,
    emphasisWeight: 700,
  },
}

const fontCache = new Map()
const faceCache = new Map()

function font(file) {
  if (!fontCache.has(file)) {
    fontCache.set(file, openSync(path.join(fontsDir, file)))
  }
  return fontCache.get(file)
}

async function faceCss(spec) {
  const key = spec.name
  if (!faceCache.has(key)) {
    const regular = await fs.readFile(path.join(fontsDir, spec.regular))
    const emphasis = await fs.readFile(path.join(fontsDir, spec.emphasis))
    faceCache.set(
      key,
      `@font-face{font-family:'${spec.name}';src:url(data:font/ttf;base64,${regular.toString('base64')}) format('truetype');font-weight:${spec.regularWeight};font-style:normal;}
      @font-face{font-family:'${spec.name}';src:url(data:font/ttf;base64,${emphasis.toString('base64')}) format('truetype');font-weight:${spec.emphasisWeight};font-style:normal;}`,
    )
  }
  return faceCache.get(key)
}

function measure(file, text, size) {
  const face = font(file)
  const run = face.layout(text)
  return (run.advanceWidth / face.unitsPerEm) * size
}

function wrap(file, text, size, maxWidth) {
  const words = text.split(/\s+/)
  const lines = []
  let current = ''
  for (const word of words) {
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

function markerSeed(text) {
  let hash = 29
  for (const char of text) hash = (Math.imul(hash, 33) + char.charCodeAt(0)) >>> 0
  return hash
}

function markerMarkup(file, text, size, x, baseline) {
  const face = font(file)
  const upem = face.unitsPerEm
  const cap = ((face.capHeight || face.ascent * 0.72) / upem) * size
  const descent = Math.abs((face.descent / upem) * size)
  const padTop = size * 0.06
  const padBottom = Math.max(size * 0.08, descent * 0.35)
  const seed = markerSeed(text)
  const line = {
    left: x,
    top: baseline - cap - padTop,
    width: measure(file, text, size),
    height: cap + padTop + padBottom,
    seed,
    isFirst: true,
    isLast: true,
  }
  const geo = buildMarkGeometry(line, markerOptions(line.height), seed)
  const path = geo.clipPath.replace(/^path\("/, '').replace(/"\)$/, '')
  const flowGain = 1 + 0.35 * (0.85 - 0.3)
  const alpha = Math.min(1, MARK_OPACITY * 0.805 * flowGain * (geo.pool.layerScale ?? 1))
  return `<g transform="translate(${geo.box.x.toFixed(2)} ${geo.box.y.toFixed(2)})" opacity="${alpha.toFixed(3)}" style="mix-blend-mode:normal"><path d="${path}" fill="${MARK}"/></g>`
}

function textNode({ x, y, size, weight, fill, family, content, anchor }) {
  const align = anchor ? ` text-anchor="${anchor}"` : ''
  return `<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}"${align}>${escapeText(content)}</text>`
}

function buildLines(card, spec) {
  const padX = 84
  const contentW = OG_WIDTH - padX * 2
  const titleSize = card.title.length > 42 ? 52 : 68
  const lines = []

  if (card.kicker) {
    lines.push({
      text: card.kicker,
      size: 26,
      weight: spec.regularWeight,
      fill: MUTED,
      file: spec.regular,
      gap: 18,
    })
  }

  const titleLines = wrap(spec.emphasis, card.title, titleSize, contentW)
  titleLines.forEach((line, index) => {
    lines.push({
      text: line,
      size: titleSize,
      weight: spec.emphasisWeight,
      fill: INK,
      file: spec.emphasis,
      mark: true,
      gap: index === titleLines.length - 1 ? 26 : 16,
    })
  })

  if (card.subtitle) {
    const subtitleSize = 30
    const wrapped = wrap(spec.regular, card.subtitle, subtitleSize, contentW)
    wrapped.forEach((line, index) => {
      lines.push({
        text: line,
        size: subtitleSize,
        weight: spec.regularWeight,
        fill: MUTED,
        file: spec.regular,
        gap: index === wrapped.length - 1 ? 0 : 8,
      })
    })
  }

  if (card.items?.length) {
    const titleFile = spec.emphasis
    const metaFile = spec.regular
    const itemSize = 28
    const metaSize = 24
    card.items.forEach((item, itemIndex) => {
      const metaWidth = measure(metaFile, item.meta, metaSize)
      const wrapped = wrap(titleFile, item.title, itemSize, contentW - metaWidth - 40)
      wrapped.forEach((line, index) => {
        lines.push({
          text: line,
          size: itemSize,
          weight: spec.emphasisWeight,
          fill: INK,
          file: titleFile,
          meta: index === 0 ? item.meta : undefined,
          metaSize,
          metaFile,
          gap:
            index === wrapped.length - 1
              ? itemIndex === card.items.length - 1
                ? 0
                : 20
              : 2,
        })
      })
    })
  }

  return { padX, lines }
}

async function renderCard(entry) {
  const spec = families[entry.card.font]
  const { padX, lines } = buildLines(entry.card, spec)
  const footerSize = 22
  const step = (line, next) =>
    line.size * 0.24 + line.gap + (next ? next.size * 0.8 : 0)
  const blockHeight = lines.reduce(
    (sum, line, index) => sum + (index === 0 ? line.size * 0.8 : step(lines[index - 1], line)),
    0,
  )
  const footerBlock = lines.at(-1).size * 0.28 + 72
  let y = Math.round((OG_HEIGHT - (blockHeight + footerBlock)) / 2 + lines[0].size * 0.8)
  const nodes = []
  const marks = []

  lines.forEach((line, index) => {
    if (line.mark) {
      marks.push(markerMarkup(line.file, line.text, line.size, padX, y))
    }
    nodes.push(
      textNode({
        x: padX,
        y,
        size: line.size,
        weight: line.weight,
        fill: line.fill,
        family: spec.name,
        content: line.text,
      }),
    )
    if (line.meta) {
      nodes.push(
        textNode({
          x: OG_WIDTH - padX,
          y,
          size: line.metaSize,
          weight: spec.regularWeight,
          fill: MUTED,
          family: spec.name,
          content: line.meta,
          anchor: 'end',
        }),
      )
    }
    if (index < lines.length - 1) y += step(line, lines[index + 1])
  })

  const ruleY = y + lines.at(-1).size * 0.28 + 32
  const footerY = ruleY + 40
  const css = await faceCss(spec)
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${OG_WIDTH}" height="${OG_HEIGHT}" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <defs><style type="text/css"><![CDATA[${css}]]></style></defs>
  <rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="${PAPER}"/>
  ${marks.join('\n  ')}
  ${nodes.join('\n  ')}
  <line x1="${padX}" y1="${ruleY}" x2="${OG_WIDTH - padX}" y2="${ruleY}" stroke="#fff" stroke-opacity="0.2" stroke-width="1"/>
  ${textNode({
    x: padX,
    y: footerY,
    size: footerSize,
    weight: spec.regularWeight,
    fill: MUTED,
    family: spec.name,
    content: entry.card.footer,
  })}
</svg>`

  await sharp(Buffer.from(svg))
    .png({ compressionLevel: 9 })
    .toFile(path.join(outDir, `${entry.id}.png`))
}

export async function generateOgImages() {
  await fs.mkdir(outDir, { recursive: true })
  const pages = socialPages()
  await Promise.all(pages.all.map((entry) => renderCard(entry)))
  console.log(`Open Graph images written to public/og/ (${pages.all.length}).`)
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  generateOgImages().catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
}
