import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { openSync } from 'fontkit'
import sharp from 'sharp'
import { OG_HEIGHT, OG_WIDTH, socialPages } from './og-pages.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const fontsDir = path.join(root, 'scripts/fonts')
const outDir = path.join(root, 'public/og')

const PAPER = '#fbfbfb'
const INK = '#191919'
const MUTED = '#646464'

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
      gap: index === titleLines.length - 1 ? 26 : 4,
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

  lines.forEach((line, index) => {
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
  ${nodes.join('\n  ')}
  <line x1="${padX}" y1="${ruleY}" x2="${OG_WIDTH - padX}" y2="${ruleY}" stroke="#000" stroke-opacity="0.2" stroke-width="1"/>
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
