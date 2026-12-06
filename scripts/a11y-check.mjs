// Runs axe-core against the built site in dist/, the way GitHub Pages serves
// it, for every page in both themes at a desktop and a phone viewport.
// Usage: pnpm build && pnpm a11y
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, devices } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'
import sharp from 'sharp'
import { socialPages } from './og-pages.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const reportDir = path.join(root, process.env.A11Y_REPORT_DIR ?? 'a11y-report')
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const NOT_FOUND_PATH = '/this-page-does-not-exist/'

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
}

// Mirrors GitHub Pages: directory index.html, extensionless .html, 404.html.
function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0])
  const file = path.join(dist, clean)
  if (!file.startsWith(dist)) return null
  const candidates = clean.endsWith('/')
    ? [path.join(file, 'index.html')]
    : [file, `${file}.html`, path.join(file, 'index.html')]
  return (
    candidates.find((c) => fs.existsSync(c) && fs.statSync(c).isFile()) ?? null
  )
}

function serve() {
  const server = http.createServer((req, res) => {
    const file = resolveFile(req.url ?? '/')
    const status = file ? 200 : 404
    const body = fs.readFileSync(file ?? path.join(dist, '404.html'))
    const type =
      TYPES[path.extname(file ?? '404.html')] ?? 'application/octet-stream'
    res.writeHead(status, { 'content-type': type })
    res.end(body)
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server))
  })
}

// Only this site's own pages. External links, such as the Echo design system
// site, are never visited.
function pagesToCheck() {
  const pages = socialPages()
  return [
    ...pages.all.map((entry) => ({
      name: entry.pathname,
      path: entry.pathname,
    })),
    { name: '404', path: NOT_FOUND_PATH },
  ]
}

const VIEWPORTS = [
  { name: 'desktop', options: { viewport: { width: 1440, height: 900 } } },
  {
    name: 'phone',
    options: (({ defaultBrowserType: _d, ...rest }) => rest)(
      devices['iPhone 13']
    ),
  },
]
const THEMES = ['light', 'dark']

async function settle(page) {
  await page.waitForFunction(
    () => document.documentElement.classList.contains('app-ready'),
    null,
    {
      timeout: 10000,
    }
  )
  // Let entrance animations (marker highlights, fades) finish so contrast is
  // measured on the resting state, not a mid-transition frame.
  await page.evaluate(async () => {
    const finite = document.getAnimations().filter((a) => {
      const timing = a.effect?.getComputedTiming()
      return timing && Number.isFinite(timing.endTime)
    })
    await Promise.race([
      Promise.allSettled(finite.map((a) => a.finished)),
      new Promise((r) => setTimeout(r, 5000)),
    ])
  })
  await page.waitForTimeout(300)
}

// The highlighter draws every mark in one page-sized overlay stacked above
// the text. axe cannot see through it and reports every text contrast as
// "needs review", so hide it while axe runs. Marks are checked separately.
async function analyzeWithoutOverlay(page) {
  const style = await page.addStyleTag({
    content: '[data-highlighters-overlay] { display: none !important; }',
  })
  try {
    return await new AxeBuilder({ page }).withTags(TAGS).analyze()
  } finally {
    await style.evaluate((node) => node.remove())
  }
}

const stats = { markedRuns: 0, focusStops: 0, focusMarkedRuns: 0 }

// --- Contrast of text drawn over highlighter marks --------------------------
// The mark is a textured SVG stroke, so contrast is measured from pixels: the
// page is captured with all text made transparent, and each text run on a
// mark is compared with the background behind it. A run fails when more than
// WORST_SHARE of its background is below the WCAG ratio for its size.

const WORST_SHARE = 0.05
const HIDE_TEXT =
  '*, *::before, *::after { color: transparent !important; -webkit-text-fill-color: transparent !important; text-decoration-color: transparent !important; text-shadow: none !important; caret-color: transparent !important; }'

// Runs in the page. Lists text runs whose boxes overlap a drawn mark, with the
// color they are painted in. `within` limits it to one element's subtree.
function collectMarkedRuns(within) {
  const overlay = document.querySelector('[data-highlighters-overlay]')
  if (!overlay) return []
  const marks = [...overlay.children]
    .map((node) => node.getBoundingClientRect())
    .filter((r) => r.width > 0 && r.height > 0)
  if (marks.length === 0) return []
  const overlaps = (a, b) =>
    a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

  const selectorOf = (el) => {
    const parts = []
    for (
      let node = el;
      node && node !== document.body;
      node = node.parentElement
    ) {
      if (node.id) {
        parts.unshift(`#${CSS.escape(node.id)}`)
        break
      }
      const parent = node.parentElement
      const same = parent
        ? [...parent.children].filter((c) => c.tagName === node.tagName)
        : []
      const index =
        same.length > 1 ? `:nth-of-type(${same.indexOf(node) + 1})` : ''
      const cls = node.classList[0] ? `.${CSS.escape(node.classList[0])}` : ''
      parts.unshift(`${node.tagName.toLowerCase()}${cls}${index}`)
    }
    return parts.join(' > ')
  }

  const root = within ? document.querySelector(within) : document.body
  if (!root) return []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const runs = []
  for (let text = walker.nextNode(); text; text = walker.nextNode()) {
    if (!text.textContent.trim()) continue
    const el = text.parentElement
    if (!el || el.closest('[data-highlighters-overlay]')) continue
    const style = getComputedStyle(el)
    if (style.visibility === 'hidden' || Number(style.opacity) === 0) continue
    const range = document.createRange()
    range.selectNodeContents(text)
    const rects = [...range.getClientRects()].filter(
      (r) => r.width > 1 && r.height > 1 && marks.some((m) => overlaps(r, m))
    )
    if (rects.length === 0) continue
    const size = parseFloat(style.fontSize)
    const bold = Number(style.fontWeight) >= 700
    runs.push({
      selector: selectorOf(el),
      text: text.textContent.trim().slice(0, 40),
      color: style.color,
      large: size >= 24 || (size >= 18.66 && bold),
      rects: rects.map((r) => ({
        x: r.left + window.scrollX,
        y: r.top + window.scrollY,
        width: r.width,
        height: r.height,
      })),
    })
  }
  return runs
}

function parseColor(value) {
  const m = value.match(/rgba?\(([^)]+)\)/)
  if (!m) return null
  const parts = m[1]
    .split(/[\s,/]+/)
    .filter(Boolean)
    .map(Number)
  return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] ?? 1 }
}

function luminance(r, g, b) {
  const lin = (c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

function ratio(l1, l2) {
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}

// `image` is raw RGB(A) in CSS pixels whose top-left sits at `origin` in page
// coordinates.
function measureRuns(image, origin, runs) {
  const failures = []
  for (const run of runs) {
    const fg = parseColor(run.color)
    if (!fg || fg.a === 0) continue
    const ratios = []
    for (const rect of run.rects) {
      const x0 = Math.max(0, Math.floor(rect.x - origin.x))
      const y0 = Math.max(0, Math.floor(rect.y - origin.y))
      const x1 = Math.min(
        image.width,
        Math.ceil(rect.x - origin.x + rect.width)
      )
      const y1 = Math.min(
        image.height,
        Math.ceil(rect.y - origin.y + rect.height)
      )
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * image.width + x) * image.channels
          const [r, g, b] = [
            image.data[i],
            image.data[i + 1],
            image.data[i + 2],
          ]
          const tr = fg.a * fg.r + (1 - fg.a) * r
          const tg = fg.a * fg.g + (1 - fg.a) * g
          const tb = fg.a * fg.b + (1 - fg.a) * b
          ratios.push(ratio(luminance(tr, tg, tb), luminance(r, g, b)))
        }
      }
    }
    if (ratios.length === 0) continue
    ratios.sort((a, b) => a - b)
    const worst = ratios[Math.floor(ratios.length * WORST_SHARE)]
    const needed = run.large ? 3 : 4.5
    if (worst < needed) {
      failures.push({
        target: run.selector,
        summary: `“${run.text}” is ${worst.toFixed(2)}:1 over the marker (needs ${needed}:1; median ${ratios[Math.floor(ratios.length / 2)].toFixed(2)}:1).`,
      })
    }
  }
  return failures
}

async function rawImage(buffer) {
  const { data, info } = await sharp(buffer)
    .raw()
    .toBuffer({ resolveWithObject: true })
  return {
    data,
    width: info.width,
    height: info.height,
    channels: info.channels,
  }
}

async function withHiddenText(page, fn) {
  const style = await page.addStyleTag({ content: HIDE_TEXT })
  try {
    return await fn()
  } finally {
    await style.evaluate((node) => node.remove())
  }
}

async function restingMarkContrast(page) {
  const runs = await page.evaluate(collectMarkedRuns, null)
  stats.markedRuns += runs.length
  if (runs.length === 0) return []
  const shot = await withHiddenText(page, () =>
    page.screenshot({ fullPage: true, scale: 'css', animations: 'disabled' })
  )
  return measureRuns(await rawImage(shot), { x: 0, y: 0 }, runs)
}

// --- Keyboard focus ------------------------------------------------------------
// Tabs through every stop. A stop fails when focusing it changes no pixels
// around it (WCAG 2.4.7). Text on the hover/focus marker stroke is measured
// the same way as resting marks.

async function frames(page) {
  await page.evaluate(
    () =>
      new Promise((r) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => setTimeout(r, 60))
        )
      )
  )
}

async function focusPass(page) {
  const issues = { focus: [], marks: [] }
  const viewport = page.viewportSize()
  await page.evaluate(() => {
    document.activeElement?.blur()
    window.scrollTo(0, 0)
  })
  const seen = new Set()
  for (let step = 0; step < 400; step++) {
    await page.keyboard.press('Tab')
    await frames(page)
    const info = await page.evaluate(() => {
      const el = document.activeElement
      if (!el || el === document.body) return null
      if (!el.id) el.setAttribute('data-a11y-focus', '')
      const r = el.getBoundingClientRect()
      const label =
        el.getAttribute('aria-label') ||
        el.textContent?.trim().slice(0, 40) ||
        el.tagName.toLowerCase()
      const id = el.id ? `#${CSS.escape(el.id)}` : '[data-a11y-focus]'
      return {
        id,
        label,
        tag: el.tagName.toLowerCase(),
        rect: { x: r.left, y: r.top, width: r.width, height: r.height },
      }
    })
    if (!info) break
    const key = `${info.tag}|${info.label}|${Math.round(info.rect.x)}|${Math.round(info.rect.y + (await page.evaluate(() => scrollY)))}`
    if (seen.has(key)) break
    seen.add(key)

    const pad = 8
    const clip = {
      x: Math.max(0, info.rect.x - pad),
      y: Math.max(0, info.rect.y - pad),
    }
    clip.width =
      Math.min(viewport.width, info.rect.x + info.rect.width + pad) - clip.x
    clip.height =
      Math.min(viewport.height, info.rect.y + info.rect.height + pad) - clip.y
    const visible = clip.width > 1 && clip.height > 1

    if (visible) {
      const focused = await page.screenshot({
        clip,
        scale: 'css',
        animations: 'disabled',
      })
      const runs = await page.evaluate(collectMarkedRuns, info.id)
      stats.focusStops += 1
      stats.focusMarkedRuns += runs.length
      if (runs.length) {
        const scroll = await page.evaluate(() => ({ x: scrollX, y: scrollY }))
        const bg = await withHiddenText(page, () =>
          page.screenshot({ clip, scale: 'css', animations: 'disabled' })
        )
        const failures = measureRuns(
          await rawImage(bg),
          { x: clip.x + scroll.x, y: clip.y + scroll.y },
          runs
        )
        issues.marks.push(
          ...failures.map((f) => ({ ...f, summary: `On focus: ${f.summary}` }))
        )
      }
      await page.evaluate(() => document.activeElement?.blur())
      await frames(page)
      const blurred = await page.screenshot({
        clip,
        scale: 'css',
        animations: 'disabled',
      })
      if (focused.equals(blurred)) {
        issues.focus.push({
          target: `${info.tag} “${info.label}”`,
          summary:
            'Focusing this element by keyboard changes nothing on screen.',
        })
      }
      // Blurring keeps the sequential focus starting point, so the next Tab
      // moves on from here.
    }
    await page.evaluate(() =>
      document
        .querySelector('[data-a11y-focus]')
        ?.removeAttribute('data-a11y-focus')
    )
  }
  return issues
}

function asViolation(id, help, helpUrl, nodes) {
  return nodes.length
    ? [
        {
          id,
          impact: 'serious',
          help,
          helpUrl,
          nodes: nodes.map((n) => ({
            target: [n.target],
            failureSummary: `Fix:\n${n.summary}`,
          })),
        },
      ]
    : []
}

async function checkCombo(browser, base, viewport, theme) {
  const results = []
  const context = await browser.newContext({
    ...viewport.options,
    colorScheme: theme,
  })
  await context.addInitScript((value) => {
    try {
      localStorage.setItem('theme', value)
    } catch {
      // Falls back to the emulated color scheme.
    }
  }, theme)
  await context.route(/googletagmanager|google-analytics/, (route) =>
    route.abort()
  )
  const page = await context.newPage()
  for (const target of pagesToCheck()) {
    await page.goto(`${base}${target.path}`, { waitUntil: 'load' })
    await settle(page)
    const actualTheme = await page.evaluate(
      () => document.documentElement.dataset.theme
    )
    if (actualTheme !== theme) {
      throw new Error(
        `${target.name} rendered in ${actualTheme} instead of ${theme}.`
      )
    }
    const axe = await analyzeWithoutOverlay(page)
    const markIssues = await restingMarkContrast(page)
    let focusIssues = { focus: [], marks: [] }
    if (viewport.name === 'desktop') {
      // Reduced motion draws the hover/focus stroke at once.
      await page.emulateMedia({ reducedMotion: 'reduce' })
      focusIssues = await focusPass(page)
      await page.emulateMedia({ reducedMotion: null })
    }
    const violations = [
      ...axe.violations,
      ...asViolation(
        'marker-contrast',
        'Text over a highlighter mark must meet WCAG contrast (1.4.3)',
        'https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html',
        [...markIssues, ...focusIssues.marks]
      ),
      ...asViolation(
        'focus-visible',
        'Keyboard focus must be visible (2.4.7)',
        'https://www.w3.org/WAI/WCAG21/Understanding/focus-visible.html',
        focusIssues.focus
      ),
    ]
    results.push({
      page: target.name,
      theme,
      viewport: viewport.name,
      violations,
      incomplete: axe.incomplete,
      passes: axe.passes.length,
    })
    const count = violations.reduce((n, v) => n + v.nodes.length, 0)
    const mark = count ? `✗ ${count} issue(s)` : '✓'
    console.log(
      `${mark.padEnd(14)} ${viewport.name.padEnd(8)} ${theme.padEnd(6)} ${target.name}`
    )
  }
  await context.close()
  return results
}

async function main() {
  if (!fs.existsSync(path.join(dist, 'index.html'))) {
    throw new Error('dist/ is missing. Run `pnpm build` first.')
  }
  const server = await serve()
  const base = `http://127.0.0.1:${server.address().port}`
  const browser = await chromium.launch()
  const results = []

  try {
    // One browser context per viewport and theme, run side by side.
    const combos = VIEWPORTS.flatMap((viewport) =>
      THEMES.map((theme) => [viewport, theme])
    )
    const perCombo = await Promise.all(
      combos.map(([viewport, theme]) =>
        checkCombo(browser, base, viewport, theme)
      )
    )
    results.push(...perCombo.flat())
  } finally {
    await browser.close()
    server.close()
  }

  console.log(
    `\nMeasured ${stats.markedRuns} text runs on resting marks, ${stats.focusStops} keyboard focus stops, ${stats.focusMarkedRuns} text runs on focus strokes.`
  )
  writeReport(results)
  const failing = results.filter((r) => r.violations.length)
  if (failing.length) {
    console.error(
      `\n${failing.length} of ${results.length} page checks have WCAG violations.`
    )
    process.exitCode = 1
  } else {
    console.log(`\nAll ${results.length} page checks pass ${TAGS.join(', ')}.`)
  }
}

function writeReport(results) {
  fs.mkdirSync(reportDir, { recursive: true })
  fs.writeFileSync(
    path.join(reportDir, 'axe-results.json'),
    JSON.stringify(results, null, 2)
  )

  // Group by rule and element so one issue repeated across themes and
  // viewports reads as one line with where it happens.
  const grouped = new Map()
  for (const r of results) {
    for (const v of r.violations) {
      for (const node of v.nodes) {
        const key = `${v.id}|${r.page}|${node.target.join(' ')}`
        const entry = grouped.get(key) ?? {
          rule: v.id,
          impact: v.impact,
          help: v.help,
          helpUrl: v.helpUrl,
          page: r.page,
          target: node.target.join(' '),
          summary: node.failureSummary?.split('\n').slice(1).join(' ').trim(),
          where: [],
        }
        entry.where.push(`${r.viewport}/${r.theme}`)
        grouped.set(key, entry)
      }
    }
  }

  const pages = [...new Set(results.map((r) => r.page))]
  const lines = [
    '# Accessibility check (axe-core)',
    '',
    `Rules: ${TAGS.join(', ')}. ${pages.length} pages × light/dark × desktop/phone = ${results.length} checks.`,
    '',
  ]
  if (grouped.size === 0) {
    lines.push(
      'No violations.',
      '',
      '| Page | Checks | Violations |',
      '| --- | --- | --- |'
    )
    for (const p of pages) {
      lines.push(
        `| \`${p}\` | ${results.filter((r) => r.page === p).length} | 0 |`
      )
    }
  } else {
    lines.push(
      `**${grouped.size} violation(s).**`,
      '',
      '| Rule | Impact | Page | Element | Where | Detail |',
      '| --- | --- | --- | --- | --- | --- |'
    )
    for (const e of grouped.values()) {
      const cell = (s) =>
        String(s ?? '')
          .replace(/\|/g, '\\|')
          .replace(/\n/g, ' ')
      lines.push(
        `| [${e.rule}](${e.helpUrl}) | ${e.impact} | \`${e.page}\` | \`${cell(e.target)}\` | ${e.where.join(', ')} | ${cell(e.summary)} |`
      )
    }
  }
  const markdown = `${lines.join('\n')}\n`
  fs.writeFileSync(path.join(reportDir, 'summary.md'), markdown)
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown)
  }
  if (grouped.size) console.log(`\n${markdown}`)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
