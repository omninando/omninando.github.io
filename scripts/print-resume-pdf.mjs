import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const url =
  process.argv[2] || process.env.RESUME_URL || 'http://127.0.0.1:5173/resume/'
const out = fileURLToPath(
  new URL('../public/fernando-coelho-resume.pdf', import.meta.url)
)
const chromePath = process.env.CHROME_PATH || '/usr/bin/google-chrome'
const port = 9223

mkdirSync(fileURLToPath(new URL('../public/', import.meta.url)), {
  recursive: true,
})

const chrome = spawn(
  chromePath,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=/tmp/chrome-resume-pdf-${process.pid}`,
    'about:blank',
  ],
  { stdio: 'ignore' }
)

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function debuggerUrl() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`)
      if (response.ok) {
        const info = await response.json()
        return info.webSocketDebuggerUrl
      }
    } catch {
      // Chrome is still starting.
    }
    await sleep(100)
  }
  throw new Error('Chrome debugging port did not open')
}

function cdp(ws) {
  let next = 0
  const pending = new Map()
  ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data)
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) reject(new Error(message.error.message))
      else resolve(message.result)
    }
  })
  return (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++next
      pending.set(id, { resolve, reject })
      ws.send(JSON.stringify({ id, method, params }))
    })
}

try {
  const browser = new WebSocket(await debuggerUrl())
  await new Promise((resolve, reject) => {
    browser.addEventListener('open', resolve, { once: true })
    browser.addEventListener('error', reject, { once: true })
  })
  const browserCdp = cdp(browser)
  const { targetId } = await browserCdp('Target.createTarget', {
    url: 'about:blank',
  })
  const targets = await (
    await fetch(`http://127.0.0.1:${port}/json/list`)
  ).json()
  const target = targets.find((item) => item.id === targetId)
  const page = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    page.addEventListener('open', resolve, { once: true })
    page.addEventListener('error', reject, { once: true })
  })
  const send = cdp(page)
  await send('Page.enable')
  await send('Page.navigate', { url })
  await send('Runtime.evaluate', {
    expression:
      "document.fonts.ready.then(() => Promise.all([document.fonts.load('400 condensed 11pt \"Martian Mono\"'), document.fonts.load('700 condensed 11pt \"Martian Mono\"')]))",
    awaitPromise: true,
  })
  const printed = await send('Page.printToPDF', {
    printBackground: false,
    preferCSSPageSize: true,
    displayHeaderFooter: false,
  })
  writeFileSync(out, Buffer.from(printed.data, 'base64'))
  console.log(out)
  page.close()
  browser.close()
} finally {
  chrome.kill()
}
