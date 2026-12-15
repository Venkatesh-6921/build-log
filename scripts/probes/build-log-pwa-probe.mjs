// scratch/build-log-pwa-probe.mjs — asserts the installable app contract in a
// real browser: manifest, icons, service worker, precache, offline reload.
//
//   node scratch/build-log-pwa-probe.mjs [url]

import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const url = process.argv[2] ?? 'http://localhost:4174/build-log/'
const width = Number(process.argv[3] ?? 1440)

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const PORT = 9341
const profile = mkdtempSync(join(tmpdir(), 'oc-pwa-'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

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

async function waitForDevtools() {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok) return
    } catch {}
    await sleep(150)
  }
  throw new Error('devtools endpoint never came up')
}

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

async function evaluate(page, expression) {
  const { result, exceptionDetails } = await page.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  })
  if (exceptionDetails) {
    throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
  }
  return result.value
}

const results = []
function check(name, pass, detail = '') {
  results.push({ name, pass, detail })
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
}

async function main() {
  await waitForDevtools()
  const target = await (await fetch(
    `http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' },
  )).json()

  const page = await connect(target.webSocketDebuggerUrl)
  await page.send('Page.enable')
  await page.send('Runtime.enable')
  await page.send('Network.enable')
  await page.send('Emulation.setDeviceMetricsOverride', {
    width, height: 900, deviceScaleFactor: 1, mobile: width < 600,
  })
  await sleep(1600)

  // --- manifest ----------------------------------------------------------
  const manifest = await evaluate(page, `(async () => {
    const link = document.querySelector('link[rel="manifest"]')
    if (!link) return { linked: false }
    const res = await fetch(link.href)
    const json = res.ok ? await res.json() : null
    const icons = []
    if (json) {
      for (const icon of json.icons ?? []) {
        const iconRes = await fetch(new URL(icon.src, link.href))
        icons.push({
          src: icon.src,
          sizes: icon.sizes,
          purpose: icon.purpose ?? '',
          status: iconRes.status,
          type: iconRes.headers.get('content-type'),
        })
      }
    }
    return { linked: true, ok: res.ok, json, icons }
  })()`)

  check('the page links a web manifest', manifest.linked === true && manifest.ok === true)
  check('the manifest names the app and stands alone',
    manifest.json?.name === 'Build log' && manifest.json?.display === 'standalone',
    `name: ${manifest.json?.name}, display: ${manifest.json?.display}`)
  check('the manifest starts at this site', manifest.json?.scope === '/build-log/',
    `scope: ${manifest.json?.scope}`)
  check('both icon sizes load as PNG',
    manifest.icons?.length >= 2 &&
      manifest.icons.every((icon) => icon.status === 200 && /image\/png/.test(icon.type ?? '')) &&
      manifest.icons.some((icon) => icon.sizes === '192x192') &&
      manifest.icons.some((icon) => icon.sizes === '512x512'),
    manifest.icons?.map((icon) => `${icon.sizes}:${icon.status}`).join(', '))
  check('there is a maskable icon',
    manifest.icons?.some((icon) => /maskable/.test(icon.purpose)))

  // --- service worker ----------------------------------------------------
  const worker = await evaluate(page, `(async () => {
    if (!('serviceWorker' in navigator)) return { supported: false }
    const reg = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise((resolve) => setTimeout(() => resolve(null), 10000)),
    ])
    await new Promise((r) => setTimeout(r, 500))
    return {
      supported: true,
      state: reg?.active?.state ?? null,
      controlled: !!navigator.serviceWorker.controller,
    }
  })()`)

  check('a service worker activates', worker.state === 'activated',
    `state: ${worker.state}`)

  const cache = await evaluate(page, `(async () => {
    const keys = await caches.keys()
    const paths = []
    for (const key of keys) {
      const entries = await (await caches.open(key)).keys()
      paths.push(...entries.map((entry) => new URL(entry.url).pathname))
    }
    return {
      count: paths.length,
      shell: paths.some((path) => path.endsWith('/index.html')),
      assets: paths.filter((path) => path.includes('/assets/')).length,
      icons: paths.some((path) => path.endsWith('/pwa-512.png')),
    }
  })()`)

  check('the worker precaches the shell and its files',
    cache.shell && cache.assets >= 3 && cache.count >= 10,
    `${cache.count} cached, ${cache.assets} assets`)
  check('the install icon is cached', cache.icons === true)

  if (!worker.controlled) {
    await page.send('Page.reload')
    await sleep(1600)
  }
  const controlled = await evaluate(page, `!!navigator.serviceWorker.controller`)
  check('this page is controlled by the worker', controlled === true)

  // --- offline reload ----------------------------------------------------
  await page.send('Network.emulateNetworkConditions', {
    offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0,
  })
  await page.send('Page.reload', { ignoreCache: true })
  await sleep(2400)
  const offline = await evaluate(page, `({
    brand: document.querySelector('.brand')?.textContent?.trim() ?? '',
    title: document.title,
    entries: document.querySelectorAll('.entry').length,
    paper: getComputedStyle(document.body).backgroundColor,
  })`)
  await page.send('Network.emulateNetworkConditions', {
    offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1,
  })

  check('the app opens with the network off', offline.brand.includes('Build log') && offline.title === 'Build log',
    `brand: ${offline.brand || 'none'}`)
  check('the offline copy is styled, not the raw shell',
    offline.paper === 'rgb(236, 240, 238)', `body: ${offline.paper}`)

  const failed = results.filter((result) => !result.pass)
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
  process.exitCode = failed.length ? 1 : 0
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    edge.kill()
    await sleep(300)
    try { rmSync(profile, { recursive: true, force: true }) } catch {}
  })
