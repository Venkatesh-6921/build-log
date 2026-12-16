// scripts/make-og.mjs — render scripts/og.html to public/og.png (1200x630).
// Needs Microsoft Edge installed, the same as the probes. No dependencies.
//
//   node scripts/make-og.mjs

import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public', 'og.png')
const PAGE = 'http://127.0.0.1:4176/scripts/og.html'
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const PORT = 9348
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.css': 'text/css; charset=utf-8',
}

if (!existsSync(EDGE)) {
  console.error(`Edge not found at ${EDGE}`)
  process.exit(1)
}

const server = createServer((req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1')
    const rel = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, '')
    const file = resolve(root, rel)
    if (!file.startsWith(root) || !existsSync(file)) {
      res.writeHead(404).end('not found')
      return
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
    res.end(readFileSync(file))
  } catch {
    res.writeHead(500).end('error')
  }
})

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl)
    const pending = new Map()
    let id = 0
    ws.addEventListener('open', () => resolve({
      send(method, params = {}) {
        const messageId = ++id
        ws.send(JSON.stringify({ id: messageId, method, params }))
        return new Promise((res, rej) => pending.set(messageId, { res, rej }))
      },
    }))
    ws.addEventListener('error', reject)
    ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data)
      const entry = pending.get(message.id)
      if (!entry) return
      pending.delete(message.id)
      if (message.error) entry.rej(new Error(message.error.message))
      else entry.res(message.result)
    })
  })
}

async function main() {
  await new Promise((done) => server.listen(4176, '127.0.0.1', done))

  const profile = mkdtempSync(join(tmpdir(), 'oc-og-'))
  const edge = spawn(EDGE, [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    'about:blank',
  ], { stdio: 'ignore' })

  try {
    let ready = false
    for (let i = 0; i < 100 && !ready; i++) {
      try {
        ready = (await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok
      } catch {}
      if (!ready) await sleep(150)
    }
    if (!ready) throw new Error('devtools endpoint never came up')

    const target = await (await fetch(
      `http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(PAGE)}`, { method: 'PUT' },
    )).json()
    const page = await connect(target.webSocketDebuggerUrl)
    await page.send('Page.enable')
    await page.send('Runtime.enable')
    await page.send('Emulation.setDeviceMetricsOverride', {
      width: 1200, height: 630, deviceScaleFactor: 1, mobile: false,
    })
    await page.send('Page.navigate', { url: PAGE })

    // Wait for the card and its web fonts, then one extra beat for the paint.
    await sleep(1200)
    await page.send('Runtime.evaluate', {
      expression: `document.fonts.ready.then(() => new Promise((r) => setTimeout(r, 400)))`,
      awaitPromise: true,
    })

    const { data } = await page.send('Page.captureScreenshot', {
      format: 'png',
      clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 },
      fromSurface: true,
      captureBeyondViewport: false,
    })
    const png = Buffer.from(data, 'base64')
    writeFileSync(out, png)
    console.log(`wrote ${out} (1200x630, ${Math.round(png.length / 1024)} KB)`)
    edge.kill()
  } finally {
    edge.kill()
    server.close()
    await sleep(300)
    try { rmSync(profile, { recursive: true, force: true }) } catch {}
  }
}

main().catch((err) => {
  console.error('og render failed:', err.message)
  process.exitCode = 1
})
