// scripts/probes/build-log-motion-probe.mjs — asserts the motion pass:
// shorter entrance, colour-only reduced motion, transform hover, press states,
// pointer-gated hovers, softer pops and a fading backdrop.
//
//   node scripts/probes/build-log-motion-probe.mjs [url] [width]

import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const url = process.argv[2] ?? 'http://localhost:4174/build-log/'
const width = Number(process.argv[3] ?? 1440)

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const PORT = 9347
const profile = mkdtempSync(join(tmpdir(), 'oc-motion-'))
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
    const exceptions = []
    let id = 0
    ws.addEventListener('open', () => resolve({
      exceptions,
      send(method, params = {}) {
        const messageId = ++id
        ws.send(JSON.stringify({ id: messageId, method, params }))
        return new Promise((res, rej) => pending.set(messageId, { res, rej }))
      },
    }))
    ws.addEventListener('error', reject)
    ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data)
      if (message.method === 'Runtime.exceptionThrown') {
        exceptions.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text)
      }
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

const keyOf = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

async function reload(page) {
  await page.send('Page.reload')
  await sleep(1300)
}

async function hover(page, selector, dx = 0, dy = 0) {
  const box = await evaluate(page, `(async () => {
    const el = document.querySelector(${JSON.stringify(selector)})
    if (!el) return null
    el.scrollIntoView({ block: 'center', behavior: 'instant' })
    await new Promise((resolve) => setTimeout(resolve, 300))
    const r = el.getBoundingClientRect()
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }
  })()`)
  if (!box) throw new Error(`no element for ${selector}`)
  await page.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved', x: box.x + dx, y: box.y + dy, buttons: 0,
  })
  await sleep(260)
  return box
}

const now = new Date()
const back = (n) => {
  const date = new Date(now)
  date.setDate(date.getDate() - n)
  return date
}
const at = (date, hour = 9) => {
  const copy = new Date(date)
  copy.setHours(hour, 0, 0, 0)
  return copy.getTime()
}

const longText =
  'The motion pass shortened every entrance, kept the colour feedback under reduced motion, moved the ledger row on the compositor instead of its padding, and gave every small control a press. This sentence is deliberately long so the entry clamps to three lines and the reader has something real to open.'

const rows = [
  { id: 'm-today', date: keyOf(now), project: 'build-log', text: longText, addedAt: at(now), mood: 'proud' },
  { id: 'm-yesterday', date: keyOf(back(1)), project: 'jobs-in', text: 'A quiet pass over the closing dates.', addedAt: at(back(1)) },
  { id: 'm-two', date: keyOf(back(2)), project: 'build-log', text: 'The ledger moved without reflow.', addedAt: at(back(2)) },
]

const seedRows = `(() => {
  localStorage.setItem('build-log.entries.v1', ${JSON.stringify(JSON.stringify(rows))})
  localStorage.removeItem('build-log.rest.v1')
  localStorage.removeItem('build-log.last-export.v1')
})()`

// Reads the authored CSS through CSSOM, so the checks see the real cascade.
const cssFacts = `(() => {
  const hoverSelectors = new Set()
  const staticSelectors = new Set()
  const frames = {}
  const rules = []

  const walk = (list, insideHover) => {
    for (const rule of list) {
      if (rule.type === CSSRule.MEDIA_RULE) {
        walk(rule.cssRules, insideHover || /hover/.test(rule.conditionText))
        continue
      }
      if (rule.selectorText) {
        rules.push({ selector: rule.selectorText, insideHover, style: rule.style })
        if (/ledger__row:hover|entry:hover \\.entry__dot|composer__save:hover|entry__more:hover/.test(rule.selectorText)) {
          (insideHover ? hoverSelectors : staticSelectors).add(rule.selectorText)
        }
      }
      if (rule.type === CSSRule.KEYFRAMES_RULE) {
        frames[rule.name] = Array.from(rule.cssRules).map((frame) => ({
          key: frame.keyText,
          transform: frame.style.transform,
        }))
      }
    }
  }

  for (const sheet of document.styleSheets) {
    try { walk(sheet.cssRules, false) } catch {}
  }

  const rule = (selector) => rules.find((item) => item.selector === selector)
  const backdrop = (selector) => {
    const found = rules.find((item) => item.selector === selector)
    return found ? found.style.animationName : null
  }

  return {
    hoverSelectors: [...hoverSelectors],
    staticSelectors: [...staticSelectors],
    leafFrames: frames['leaf-pop'] ?? [],
    moodFrames: frames['mood-pop'] ?? [],
    readerBackdrop: backdrop('.reader::backdrop'),
    postcardBackdrop: backdrop('.postcard-dialog::backdrop'),
    ledgerTransition: rule('.ledger__row')?.style.transition ?? '',
    ledgerNameTransition: rule('.ledger__name')?.style.transition ?? '',
  }
})()`

async function main() {
  await waitForDevtools()
  const target = await (await fetch(
    `http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' },
  )).json()

  const page = await connect(target.webSocketDebuggerUrl)
  await page.send('Page.enable')
  await page.send('Runtime.enable')
  await page.send('Emulation.setDeviceMetricsOverride', {
    width, height: 900, deviceScaleFactor: 1, mobile: width < 600,
  })

  for (let i = 0; i < 60; i++) {
    if (await evaluate(page, `!!document.querySelector('.composer__text')`)) break
    await sleep(150)
  }

  await evaluate(page, `localStorage.clear()`)
  await reload(page)
  await evaluate(page, seedRows)
  await reload(page)

  // --- 1. entrance timings ------------------------------------------------
  const timing = await evaluate(page, `(() => {
    const pick = (selector) => {
      const el = document.querySelector(selector)
      if (!el) return null
      const style = getComputedStyle(el)
      return {
        duration: parseFloat(style.animationDuration),
        delay: parseFloat(style.animationDelay),
        name: style.animationName,
      }
    }
    const sections = ['.masthead__text > *', '.calendar', '.composer', '.shelf', '.ledger', '.log']
    return sections.map((selector) => ({ selector, ...pick(selector) }))
  })()`)

  for (const item of timing) {
    const total = item ? Math.round((item.duration + item.delay) * 1000) : null
    check(
      `entrance ${item.selector} settles fast`,
      !!item && item.name === 'rise-in' && total <= 440,
      item ? `${total}ms` : 'missing',
    )
  }

  // --- 2. pointer-gated movement hovers ----------------------------------
  const css = await evaluate(page, cssFacts)
  check('hover movement lives behind @media (hover)', css.hoverSelectors.length >= 4, `${css.hoverSelectors.length} rules`)
  check('no movement hover escapes the media query', css.staticSelectors.length === 0, css.staticSelectors.join(' | ') || 'none')
  check('ledger hover no longer animates padding', !/padding/.test(css.ledgerTransition), css.ledgerTransition)
  check('ledger name moves by transform', /transform/.test(css.ledgerNameTransition), css.ledgerNameTransition)

  // --- 3. ledger hover does not shift layout ------------------------------
  await evaluate(page, `(() => {
    const row = document.querySelector('.ledger__row')
    if (row) row.scrollIntoView({ block: 'center', behavior: 'instant' })
  })()`)
  await sleep(350)
  const rowBefore = await evaluate(page, `(() => {
    const row = document.querySelector('.ledger__row')
    if (!row) return null
    const name = row.querySelector('.ledger__name')
    const r = row.getBoundingClientRect()
    return { width: r.width, height: r.height, nameLeft: name?.offsetLeft ?? null }
  })()`)
  await hover(page, '.ledger__row')
  const rowAfter = await evaluate(page, `(() => {
    const row = document.querySelector('.ledger__row')
    const name = row?.querySelector('.ledger__name')
    const r = row.getBoundingClientRect()
    return {
      width: r.width,
      height: r.height,
      nameLeft: name?.offsetLeft ?? null,
      nameTransform: name ? getComputedStyle(name).transform : null,
    }
  })()`)
  const sameBox = rowBefore && rowAfter
    && Math.abs(rowBefore.width - rowAfter.width) < 0.5
    && Math.abs(rowBefore.height - rowAfter.height) < 0.5
    && rowBefore.nameLeft === rowAfter.nameLeft
  check('ledger hover keeps the row layout still', sameBox, JSON.stringify({ before: rowBefore, after: rowAfter?.nameLeft }))
  const nameShift = rowAfter?.nameTransform?.match(/^matrix\(1, 0, 0, 1, ([-0-9.]+), 0\)$/)
  check(
    'ledger name slides on hover',
    !!nameShift && Math.abs(Number(nameShift[1]) - 4) < 0.5,
    rowAfter?.nameTransform ?? 'missing',
  )

  // --- 4. press feedback ---------------------------------------------------
  await hover(page, '.entry')
  const entryBox = await hover(page, '.entry__best')
  await page.send('Input.dispatchMouseEvent', {
    type: 'mousePressed', x: entryBox.x, y: entryBox.y, button: 'left', buttons: 1, clickCount: 1,
  })
  await sleep(180)
  const pressed = await evaluate(page, `(() => {
    const el = document.querySelector('.entry__best')
    return el ? getComputedStyle(el).transform : null
  })()`)
  await page.send('Input.dispatchMouseEvent', {
    type: 'mouseReleased', x: entryBox.x, y: entryBox.y, button: 'left', buttons: 0, clickCount: 1,
  })
  const scaleValue = pressed && pressed.startsWith('matrix(') ? parseFloat(pressed.slice(7)) : NaN
  check('small controls scale down on press', scaleValue > 0.9 && scaleValue < 0.99, pressed ?? 'missing')

  // --- 5. softer pops ------------------------------------------------------
  const leafStart = css.leafFrames.find((f) => f.key === '0%')?.transform ?? ''
  const moodStart = css.moodFrames.find((f) => f.key === '0%')?.transform ?? ''
  check('leaf pop starts at 0.6', /scale\(0\.6\)/.test(leafStart), leafStart)
  check('mood pop starts at 0.65', /scale\(0\.65\)/.test(moodStart), moodStart)

  // --- 6. backdrop fades with the card ------------------------------------
  check('reader backdrop fades in', css.readerBackdrop === 'backdrop-in', String(css.readerBackdrop))
  check('postcard backdrop fades in', css.postcardBackdrop === 'backdrop-in', String(css.postcardBackdrop))

  // --- 7. reduced motion keeps colour, drops movement ---------------------
  await page.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  })
  await reload(page)
  const reduced = await evaluate(page, `(() => {
    const save = document.querySelector('.composer__save')
    const masthead = document.querySelector('.masthead__text > *')
    if (!save || !masthead) return null
    const s = getComputedStyle(save)
    const m = getComputedStyle(masthead)
    return {
      duration: s.transitionDuration,
      properties: s.transitionProperty,
      animation: m.animationDuration,
    }
  })()`)
  check(
    'reduced motion still confirms colour at 120ms',
    !!reduced && /0\.12s/.test(reduced.duration) && /background-color/.test(reduced.properties),
    reduced ? `${reduced.duration} / ${reduced.properties}` : 'missing',
  )
  check(
    'reduced motion strips transform transitions',
    !!reduced && !/transform/.test(reduced.properties),
    reduced?.properties ?? 'missing',
  )
  check(
    'reduced motion collapses entrance animation',
    !!reduced && parseFloat(reduced.animation) < 0.001,
    reduced?.animation ?? 'missing',
  )

  check('no page exceptions', page.exceptions.length === 0, page.exceptions.join(' | ') || 'none')

  const passed = results.filter((r) => r.pass).length
  console.log(`\n${passed}/${results.length} checks passed`)
  if (passed !== results.length) process.exitCode = 1
}

main()
  .catch((err) => {
    console.error('probe failed:', err.message)
    process.exitCode = 1
  })
  .finally(async () => {
    edge.kill()
    await sleep(300)
    try { rmSync(profile, { recursive: true, force: true }) } catch {}
  })
