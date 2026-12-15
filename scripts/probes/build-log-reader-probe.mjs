// scratch/build-log-reader-probe.mjs — asserts the three-line clamp and the
// full-text reader card in a real browser.
//
//   node scratch/build-log-reader-probe.mjs [url] [width]
//
// Screenshots can't show whether a dialog trapped focus, whether Escape
// returned focus to its trigger, or whether the clamp is really three lines.
// This drives Edge over the DevTools protocol and asserts each behaviour.

import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const url = process.argv[2] ?? 'http://localhost:5173'
const width = Number(process.argv[3] ?? 1440)

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const PORT = 9337
const profile = mkdtempSync(join(tmpdir(), 'oc-reader-'))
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

const results = []
function check(name, pass, detail = '') {
  results.push({ name, pass, detail })
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
}

const LONG = Array.from(
  { length: 22 },
  (_, i) =>
    `Paragraph ${i + 1}: the detail pass now keeps the closing date when the page actually has one, which is most of the time but never all of it.`,
).join('\n\n')

const seed = `
(() => {
  const key = 'build-log.entries.v1'
  const day = (offset) => {
    const d = new Date()
    d.setDate(d.getDate() - offset)
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
  }
  const rows = [
    { id: 'short', date: day(0), text: 'Short one.', addedAt: Date.now() },
    { id: 'long', date: day(1), text: ${JSON.stringify(LONG)}, addedAt: Date.now() - 1000 },
  ]
  localStorage.setItem(key, JSON.stringify(rows))
})()
`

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

async function pressEscape(page) {
  for (const type of ['rawKeyDown', 'keyUp']) {
    await page.send('Input.dispatchKeyEvent', {
      type,
      key: 'Escape',
      code: 'Escape',
      windowsVirtualKeyCode: 27,
      nativeVirtualKeyCode: 27,
    })
  }
  await sleep(400)
}

async function main() {
  await waitForDevtools()
  const target = await (await fetch(
    `http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' },
  )).json()

  const page = await connect(target.webSocketDebuggerUrl)
  await page.send('Page.enable')
  await page.send('Runtime.enable')
  await page.send('Emulation.setDeviceMetricsOverride', {
    width,
    height: 900,
    deviceScaleFactor: 1,
    mobile: width < 600,
  })

  for (let i = 0; i < 60; i++) {
    if (await evaluate(page, `!!document.querySelector('.composer__text')`)) break
    await sleep(150)
  }

  await evaluate(page, seed)
  await page.send('Page.reload')
  await sleep(1200)

  // --- clamp -------------------------------------------------------------
  const clamp = await evaluate(page, `(() => {
    const rows = [...document.querySelectorAll('.entry')]
    const byId = (id) => rows.find((row) => row.querySelector('.entry__text')?.textContent.includes(id === 'short' ? 'Short one.' : 'Paragraph 1:'))
    const short = byId('short')
    const long = byId('long')
    const shortText = short.querySelector('.entry__text')
    const longText = long.querySelector('.entry__text')
    const style = getComputedStyle(longText)
    const lineHeight = parseFloat(style.lineHeight)
    const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)
    return {
      shortButtons: short.querySelectorAll('.entry__more').length,
      longButtons: long.querySelectorAll('.entry__more').length,
      clamp: style.webkitLineClamp,
      clientHeight: longText.clientHeight,
      scrollHeight: longText.scrollHeight,
      lines: Math.round((longText.clientHeight + padding) / lineHeight),
      shortScrolls: shortText.scrollHeight > shortText.clientHeight + 1,
      ellipsis: style.textOverflow || style.overflow,
    }
  })()`)

  check('short entry has no "Read the rest"', clamp.shortButtons === 0)
  check('long entry has exactly one "Read the rest"', clamp.longButtons === 1)
  check('clamp is set to 3 lines', clamp.clamp === '3', `-webkit-line-clamp: ${clamp.clamp}`)
  check('long entry renders exactly 3 lines', clamp.lines === 3, `${clamp.lines} lines`)
  check('long entry really overflows its 3 lines', clamp.scrollHeight > clamp.clientHeight + 1,
    `${clamp.clientHeight}px visible of ${clamp.scrollHeight}px`)
  check('short entry does not overflow', clamp.shortScrolls === false)

  // --- open --------------------------------------------------------------
  const opened = await evaluate(page, `(async () => {
    const button = [...document.querySelectorAll('.entry')]
      .find((row) => row.querySelector('.entry__more'))
      .querySelector('.entry__more')
    button.focus()
    button.click()
    await new Promise((r) => setTimeout(r, 500))
    const dialog = document.querySelector('dialog.reader')
    const body = dialog.querySelector('.reader__body')
    const stored = JSON.parse(localStorage.getItem('build-log.entries.v1')).find((e) => e.id === 'long')
    return {
      open: dialog.open,
      modal: dialog.matches(':modal'),
      textMatches: dialog.querySelector('.reader__text').textContent === stored.text,
      textScrolls: body.scrollHeight > body.clientHeight + 1,
      hasClose: !!dialog.querySelector('.reader__close'),
      activeInDialog: dialog.contains(document.activeElement),
      bodyOverflow: getComputedStyle(body).overflowY,
    }
  })()`)

  check('click opens the card', opened.open === true)
  check('card is a true modal (background inert)', opened.modal === true)
  check('card shows the whole entry, not the clamp', opened.textMatches === true)
  check('tall text scrolls inside the card', opened.textScrolls === true,
    `overflow-y: ${opened.bodyOverflow}`)
  check('focus moves into the card', opened.activeInDialog === true)

  // --- scroll cue --------------------------------------------------------
  const scrolled = await evaluate(page, `(async () => {
    const viewport = document.querySelector('.reader__viewport')
    const body = document.querySelector('.reader__body')
    const before = { more: viewport.dataset.more, from: viewport.dataset.from }
    body.scrollTop = body.scrollHeight
    await new Promise((r) => setTimeout(r, 300))
    const after = { more: viewport.dataset.more, from: viewport.dataset.from }
    body.scrollTop = 0
    await new Promise((r) => setTimeout(r, 300))
    return { before, after }
  })()`)

  check(
    'bottom fade shows while text continues below',
    scrolled.before.more === 'true' && scrolled.before.from === 'false',
    JSON.stringify(scrolled.before),
  )
  check(
    'fades flip at the end of the text',
    scrolled.after.more === 'false' && scrolled.after.from === 'true',
    JSON.stringify(scrolled.after),
  )

  // --- Escape ------------------------------------------------------------
  await pressEscape(page)
  const escaped = await evaluate(page, `(() => {
    const dialog = document.querySelector('dialog.reader')
    const active = document.activeElement
    return {
      open: dialog.open,
      focusReturned: active?.classList?.contains('entry__more') ?? false,
      activeLabel: active?.textContent?.trim().slice(0, 20) ?? active?.tagName,
    }
  })()`)

  check('Escape closes the card', escaped.open === false)
  check('focus returns to the "Read the rest" button', escaped.focusReturned === true,
    `active: ${escaped.activeLabel}`)

  // --- backdrop click closes ---------------------------------------------
  const backdrop = await evaluate(page, `(async () => {
    const button = [...document.querySelectorAll('.entry')]
      .find((row) => row.querySelector('.entry__more'))
      .querySelector('.entry__more')
    button.click()
    await new Promise((r) => setTimeout(r, 450))
    const dialog = document.querySelector('dialog.reader')
    const box = dialog.getBoundingClientRect()
    return { open: dialog.open, top: box.top, left: box.left }
  })()`)

  check('reopens with the button', backdrop.open === true)

  await page.send('Input.dispatchMouseEvent', {
    type: 'mousePressed', x: 5, y: 5, button: 'left', clickCount: 1,
  })
  await page.send('Input.dispatchMouseEvent', {
    type: 'mouseReleased', x: 5, y: 5, button: 'left', clickCount: 1,
  })
  await sleep(450)

  const afterBackdrop = await evaluate(page,
    `document.querySelector('dialog.reader').open`)
  check('clicking the backdrop closes the card', afterBackdrop === false)

  // --- composer ----------------------------------------------------------
  const composer = await evaluate(page, `(async () => {
    const area = document.querySelector('.composer__text')
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set
    setter.call(area, 'line one')
    area.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    area.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', shiftKey: true, bubbles: true }))
    await new Promise((r) => requestAnimationFrame(r))
    const stillTyping = document.querySelectorAll('.entry').length
    area.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await new Promise((r) => setTimeout(r, 250))
    const stored = JSON.parse(localStorage.getItem('build-log.entries.v1'))
    return {
      rowsBeforeEnter: stillTyping,
      rowsAfterEnter: document.querySelectorAll('.entry').length,
      saved: stored.some((e) => e.text === 'line one'),
      trimmed: stored.find((e) => e.text === 'line one')?.text,
    }
  })()`)

  check('Shift+Enter types instead of saving', composer.saved === true && composer.rowsBeforeEnter === 2)
  check('Enter saves the entry', composer.saved === true && composer.rowsAfterEnter === 3,
    `${composer.rowsBeforeEnter} rows before, ${composer.rowsAfterEnter} after`)

  // --- editing a clamped entry -------------------------------------------
  const edited = await evaluate(page, `(async () => {
    const q = (s) => document.querySelector(s)
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set
    const rowWith = (needle) => [...document.querySelectorAll('.entry')]
      .find((row) => row.querySelector('.entry__text')?.textContent.includes(needle))

    const edit = async (needle, next) => {
      rowWith(needle).querySelector('.entry__edit-button').click()
      await wait(150)
      const area = q('.entry__edit textarea')
      setter.call(area, next)
      area.dispatchEvent(new Event('input', { bubbles: true }))
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      q('.entry__edit-save').click()
      await wait(400)
    }

    await edit('Paragraph 1:', 'Now short.')
    const shortened = {
      buttons: document.querySelectorAll('.entry__more').length,
      text: rowWith('Now short.')?.querySelector('.entry__text')?.textContent,
    }

    const longAgain = Array.from(
      { length: 30 },
      (_, i) => 'Sentence ' + (i + 1) + ' keeps going well past the third line of the entry text.',
    ).join(' ')
    await edit('Now short.', longAgain)
    const restored = {
      buttons: document.querySelectorAll('.entry__more').length,
      stored: JSON.parse(localStorage.getItem('build-log.entries.v1'))
        .some((e) => e.text === longAgain),
    }

    const rowsBefore = document.querySelectorAll('.entry').length
    rowWith('Sentence 1 ').querySelector('.entry__delete').click()
    await wait(600)
    return {
      shortened,
      buttonsAtRestore: restored.buttons,
      storedAtRestore: restored.stored,
      rowsBefore,
      rowsAfterDelete: document.querySelectorAll('.entry').length,
    }
  })()`)

  check('editing a long entry down to one line drops the button',
    edited.shortened.buttons === 0 && edited.shortened.text === 'Now short.',
    `${edited.shortened.buttons} buttons, text "${edited.shortened.text}"`)
  check('editing it long again brings the button back',
    edited.buttonsAtRestore === 1 && edited.storedAtRestore === true)
  check('deleting a clamped entry removes the row',
    edited.rowsAfterDelete === edited.rowsBefore - 1,
    `${edited.rowsBefore} → ${edited.rowsAfterDelete}`)

  // --- layout ------------------------------------------------------------
  const layout = await evaluate(page, `({
    overflow: document.documentElement.scrollWidth > window.innerWidth,
    width: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  })`)
  check(`no horizontal overflow at ${width}px`, layout.overflow === false,
    `${layout.scrollWidth} scroll of ${layout.width}`)

  const failed = results.filter((r) => !r.pass)
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
  if (failed.length) process.exitCode = 1
}

main()
  .catch((err) => { console.error('probe failed:', err.message); process.exitCode = 1 })
  .finally(async () => {
    edge.kill()
    await sleep(300)
    try { rmSync(profile, { recursive: true, force: true }) } catch {}
  })
