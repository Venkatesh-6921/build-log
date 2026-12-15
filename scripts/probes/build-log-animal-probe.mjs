// scratch/build-log-animal-probe.mjs — asserts the five animal additions:
// panda moods, sticker shelf, on-this-day memory, rest day, week postcard.
//
//   node scratch/build-log-animal-probe.mjs [url] [width]

import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const url = process.argv[2] ?? 'http://localhost:5173'
const width = Number(process.argv[3] ?? 1440)

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const PORT = 9341
const profile = mkdtempSync(join(tmpdir(), 'oc-animal-'))
const downloads = mkdtempSync(join(tmpdir(), 'oc-animal-dl-'))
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

const seedStreak = `
(() => {
  const key = 'build-log.entries.v1'
  const now = new Date()
  const at = (date, hour = 9) => {
    const copy = new Date(date)
    copy.setHours(hour, 0, 0, 0)
    return copy.getTime()
  }
  const keyOf = (date) => date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0')
  const back = (n) => {
    const date = new Date(now)
    date.setDate(date.getDate() - n)
    return date
  }
  const monthsBack = (n) => new Date(now.getFullYear(), now.getMonth() - n, now.getDate())
  const projects = ['build-log', 'jobs-in', 'skill-blast-film']
  const rows = []
  for (let i = 0; i < 7; i += 1) {
    rows.push({
      id: 'streak-' + i,
      date: keyOf(back(i)),
      project: projects[i % projects.length],
      text: i === 0 ? 'Today: the panda earned a crown.' : 'A day in the seven-day run, number ' + (7 - i) + '.',
      addedAt: i === 0 ? at(now, 22) : at(back(i), 10),
    })
  }
  rows.push({
    id: 'memory-1',
    date: keyOf(monthsBack(1)),
    project: 'build-log',
    text: 'A month ago today: the first calendar and a quiet skyline.',
    addedAt: at(monthsBack(1), 11),
  })
  rows.push({
    id: 'memory-2',
    date: keyOf(monthsBack(2)),
    project: 'jobs-in',
    text: 'Two months ago today: the detail pass learned to keep a closing date.',
    addedAt: at(monthsBack(2), 15),
  })
  localStorage.setItem(key, JSON.stringify(rows))
  localStorage.removeItem('build-log.rest.v1')
  localStorage.removeItem('build-log.last-export.v1')
})()
`

const seedRest = `
(() => {
  const key = 'build-log.entries.v1'
  const now = new Date()
  const back = (n) => {
    const date = new Date(now)
    date.setDate(date.getDate() - n)
    return date
  }
  const keyOf = (date) => date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0')
  const rows = [3, 2, 1].map((offset, index) => ({
    id: 'rest-' + offset,
    date: keyOf(back(offset)),
    project: index === 0 ? 'jobs-in' : 'build-log',
    text: 'One of the three days before the rest day, number ' + (index + 1) + '.',
    addedAt: Date.now() - index * 1000,
  }))
  localStorage.setItem(key, JSON.stringify(rows))
  localStorage.removeItem('build-log.rest.v1')
  localStorage.removeItem('build-log.last-export.v1')
})()
`

const setComposerText = (text) => `(async () => {
  const area = document.querySelector('.composer__text')
  const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set
  set.call(area, ${JSON.stringify(text)})
  area.dispatchEvent(new Event('input', { bubbles: true }))
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  return document.querySelector('.mascot')?.dataset.curious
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
  await page.send('Page.setDownloadBehavior', {
    behavior: 'allow',
    downloadPath: downloads,
  }).catch(() => {})

  for (let i = 0; i < 60; i++) {
    if (await evaluate(page, `!!document.querySelector('.composer__text')`)) break
    await sleep(150)
  }
  await evaluate(page, `localStorage.clear()`)
  await reload(page)

  // --- a new log ---------------------------------------------------------
  check('the shelf holds five stickers',
    (await evaluate(page, `document.querySelectorAll('.shelf__item').length`)) === 5)
  check('a new log has no earned stickers',
    (await evaluate(page, `[...document.querySelectorAll('.shelf__item')].every((item) => item.dataset.earned === 'false')`)) === true)
  check('a locked sticker is drawn as a dashed outline',
    (await evaluate(page, `getComputedStyle(document.querySelector('.shelf__item[data-earned="false"] .shelf__disc')).borderTopStyle`)) === 'dashed')
  check('the shelf names the next thing to earn',
    (await evaluate(page, `document.querySelector('.shelf__next')?.textContent.trim()`)) === 'Next: Write one line')
  check('a new log has no memory line',
    (await evaluate(page, `!!document.querySelector('.memory')`)) === false)
  check('a new log has no postcard button',
    (await evaluate(page, `!!document.querySelector('.foot__action--postcard')`)) === false)

  // --- moods while typing ------------------------------------------------
  check('the mascot starts calm',
    (await evaluate(page, `document.querySelector('.mascot')?.dataset.curious`)) === 'false')
  check('typing perks the ears',
    (await evaluate(page, setComposerText('A line about the probe.'))) === 'true')
  check('the ear actually moves',
    (await evaluate(page, `getComputedStyle(document.querySelector('.mascot__ear--left')).transform`)) !== 'none')
  check('clearing the words settles the ears',
    (await evaluate(page, setComposerText(''))) === 'false')

  // --- save hops and earns the first mark --------------------------------
  const hop = await evaluate(page, `(async () => {
    const area = document.querySelector('.composer__text')
    const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set
    set.call(area, 'The very first line in this browser.')
    area.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    document.querySelector('.composer__save').click()
    await new Promise((r) => setTimeout(r, 90))
    const mascot = document.querySelector('.mascot')
    return {
      hopping: mascot?.classList.contains('is-hopping') ?? false,
      earned: document.querySelector('.shelf__item[data-earned="true"]')?.querySelector('.shelf__name')?.textContent ?? null,
      count: document.querySelector('.shelf__count')?.textContent.trim() ?? '',
    }
  })()`)
  check('saving makes the panda hop', hop.hopping === true)
  check('the first save earns the first sticker', hop.earned === 'First mark', hop.earned ?? '')
  check('a newly earned sticker is marked fresh',
    (await evaluate(page, `document.querySelector('.shelf__item[data-earned="true"]')?.dataset.fresh`)) === 'true')
  const expectedFirstCount = await evaluate(page, `(() => {
    const hour = new Date().getHours()
    return hour >= 20 || hour < 5 ? '2 of 5' : '1 of 5'
  })()`)
  check('the shelf counts the earned sticker', hop.count === expectedFirstCount, hop.count)

  // --- seven days, night owl, three projects, memory ---------------------
  await evaluate(page, seedStreak)
  await reload(page)

  check('a page load does not replay the sticker pop',
    (await evaluate(page, `[...document.querySelectorAll('.shelf__item')].every((item) => item.dataset.fresh === 'false')`)) === true)
  check('seven days brings the paper crown',
    (await evaluate(page, `document.querySelector('.mascot')?.dataset.crown`)) === 'true')
  check('the crown is drawn above the panda',
    (await evaluate(page, `!!document.querySelector('.mascot__art .mascot__crown')`)) === true)
  check('a late save earns the night owl',
    (await evaluate(page, `[...document.querySelectorAll('.shelf__item')].find((item) => item.querySelector('.shelf__name')?.textContent === 'Night owl')?.dataset.earned`)) === 'true')
  check('seven days and three projects fill four of five',
    (await evaluate(page, `document.querySelector('.shelf__count')?.textContent.trim()`)) === '4 of 5')
  check('the shelf shows the last sticker still to earn',
    (await evaluate(page, `document.querySelector('.shelf__next')?.textContent.trim()`)) === 'Next: Export your log once')

  const sleepy = await evaluate(page, `(async () => {
    const mascot = document.querySelector('.mascot')
    mascot.dataset.sleepy = 'true'
    await new Promise((r) => setTimeout(r, 300))
    const lids = getComputedStyle(document.querySelector('.mascot__lids')).opacity
    const eyes = getComputedStyle(document.querySelector('.mascot__eyes')).opacity
    mascot.dataset.sleepy = 'false'
    return { lids, eyes }
  })()`)
  check('sleepy closes the eyes and opens the lids', sleepy.lids === '1' && sleepy.eyes === '0', JSON.stringify(sleepy))

  check('a memory appears on the same day a month ago',
    (await evaluate(page, `document.querySelector('.memory__label')?.textContent`)) === 'A month ago today')
  const memoryBefore = await evaluate(page, `document.querySelector('.memory__text')?.textContent`)
  const memoryAfter = await evaluate(page, `(async () => {
    document.querySelector('.memory__shuffle')?.click()
    await new Promise((r) => setTimeout(r, 320))
    return document.querySelector('.memory__text')?.textContent
  })()`)
  check('shuffle moves to an older memory',
    memoryBefore !== memoryAfter && (await evaluate(page, `document.querySelector('.memory__label')?.textContent`)) === '2 months ago today')

  const memoryFilters = await evaluate(page, `(async () => {
    const pause = (ms) => new Promise((r) => setTimeout(r, ms))
    const input = document.querySelector('.search__input')
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    const type = async (value) => {
      set.call(input, value)
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await pause(140)
    }
    const hasMemory = () => !!document.querySelector('.memory')
    const rowFor = (name) => Array.from(document.querySelectorAll('.ledger__row'))
      .find((row) => row.querySelector('.ledger__name')?.textContent === name)

    await type('film')
    const search = hasMemory()
    await type('')

    rowFor('build-log')?.click()
    await pause(180)
    const project = hasMemory()
    rowFor('All projects')?.click()
    await pause(180)

    document.querySelector('.calendar__day.is-filled:not(.is-today)')?.click()
    await pause(200)
    const day = hasMemory()
    document.querySelector('.daybar__clear')?.click()
    await pause(200)

    return { search, project, day, restored: hasMemory() }
  })()`)
  check('search hides the memory line', memoryFilters.search === false)
  check('a project filter hides the memory line', memoryFilters.project === false)
  check('a picked day hides the memory line', memoryFilters.day === false)
  check('clearing the filters brings the memory back', memoryFilters.restored === true)

  // --- rest day ----------------------------------------------------------
  await evaluate(page, seedRest)
  await reload(page)

  check('a run at risk offers a rest day',
    (await evaluate(page, `!!document.querySelector('.streak__rest-action')`)) === true)
  check('the streak starts at three days',
    (await evaluate(page, `document.querySelector('.streak__now')?.textContent.trim()`)) === '3 days in a row.')
  const rest = await evaluate(page, `(async () => {
    document.querySelector('.streak__rest-action').click()
    await new Promise((r) => setTimeout(r, 420))
    const restTile = document.querySelector('.calendar__day.is-rest')
    return {
      resting: document.querySelector('.mascot')?.dataset.resting,
      blanket: getComputedStyle(document.querySelector('.mascot__blanket')).display,
      streak: document.querySelector('.streak__now')?.textContent.trim(),
      line: document.querySelector('.streak__rest')?.textContent.trim(),
      zzz: !!document.querySelector('.mascot__zzz'),
      tile: restTile?.getAttribute('title') ?? null,
      button: !!document.querySelector('.streak__rest-action'),
      saved: JSON.parse(localStorage.getItem('build-log.rest.v1') || '[]'),
    }
  })()`)
  check('taking a rest day tucks the panda in', rest.resting === 'true' && rest.blanket === 'block')
  check('the rest day does not add a day to the run', rest.streak === '3 days in a row.', rest.streak)
  check('the masthead says the run is safe', rest.line === 'Rest day. The run is safe.', rest.line ?? '')
  check('the panda sleeps under the blanket', rest.zzz === true)
  check('the calendar folds the rest day corner', (rest.tile ?? '').includes('rest day'), rest.tile ?? '')
  check('the rest day is spent and the button goes', rest.button === false)
  check('one rest day is saved for this month', rest.saved.length === 1 && rest.saved[0].startsWith(keyOf(new Date()).slice(0, 7)), JSON.stringify(rest.saved))

  // --- week postcard -----------------------------------------------------
  check('a week with entries offers a postcard',
    (await evaluate(page, `!!document.querySelector('.foot__action--postcard')`)) === true)
  await evaluate(page, `document.querySelector('.foot__action--postcard').click()`)
  await sleep(500)

  const card = await evaluate(page, `(() => {
    const dialog = document.querySelector('.postcard-dialog')
    return {
      open: dialog?.open ?? false,
      days: document.querySelectorAll('.postcard__day').length,
      count: document.querySelector('.postcard__days')?.textContent.trim(),
      quote: document.querySelector('.postcard__quote blockquote')?.textContent.trim() ?? '',
      stamp: !!document.querySelector('.postcard__stamp svg'),
      today: document.querySelectorAll('.postcard__day[data-today="true"]').length,
      rest: document.querySelectorAll('.postcard__day[data-rest="true"]').length,
    }
  })()`)
  check('the postcard dialog opens', card.open === true)
  check('the postcard shows seven days', card.days === 7)
  check('the postcard counts the days written', card.count === '3', card.count)
  check('the postcard quotes a line from the week', card.quote.length > 10)
  check('the postcard carries the panda stamp', card.stamp === true)
  check('the postcard marks today and the rest day', card.today === 1 && card.rest === 1)

  const saved = await evaluate(page, `(async () => {
    document.querySelector('.postcard__save').click()
    await new Promise((r) => setTimeout(r, 2200))
    return document.querySelector('.postcard__save')?.textContent.trim()
  })()`)
  check('Save PNG draws the card and reports back', saved === 'Saved', saved ?? '')

  let png = null
  try {
    const file = readdirSync(downloads).find((name) => name.endsWith('.png'))
    if (file) {
      const data = readFileSync(join(downloads, file))
      png = { file, width: data.readUInt32BE(16), height: data.readUInt32BE(20), bytes: data.length }
    }
  } catch {}
  check('the downloaded postcard is a 1080x1350 PNG',
    png?.width === 1080 && png?.height === 1350, png ? `${png.width}x${png.height}, ${png.bytes} B` : 'no file')

  check('the postcard closes',
    (await evaluate(page, `(async () => {
      document.querySelector('.postcard__close').click()
      await new Promise((r) => setTimeout(r, 320))
      return !document.querySelector('.postcard-dialog')?.open
    })()`)) === true)

  // --- layout ------------------------------------------------------------
  const layout = await evaluate(page, `(() => {
    const shell = document.querySelector('.shell').getBoundingClientRect()
    const shelf = document.querySelector('.shelf').getBoundingClientRect()
    return {
      inner: innerWidth,
      scroll: document.documentElement.scrollWidth,
      shellRight: shell.right,
      shelfRight: shelf.right,
      shelfLeft: shelf.left,
    }
  })()`)
  check(`no horizontal overflow at ${width}px`,
    layout.scroll <= layout.inner, `${layout.scroll} <= ${layout.inner}`)
  check(`the shelf stays inside the page at ${width}px`,
    layout.shelfLeft >= 0 && layout.shelfRight <= layout.inner + 0.5,
    `${Math.round(layout.shelfLeft)}..${Math.round(layout.shelfRight)}`)

  await evaluate(page, `document.querySelector('.foot__action--postcard')?.click()`)
  await sleep(450)
  const preview = await evaluate(page, `(() => {
    const dialog = document.querySelector('.postcard-dialog')
    const box = dialog?.getBoundingClientRect()
    return {
      left: box?.left ?? -1,
      right: box?.right ?? -1,
      width: box?.width ?? 0,
      inner: innerWidth,
      scroll: dialog?.scrollWidth ?? 0,
      client: dialog?.clientWidth ?? 0,
    }
  })()`)
  check(`the postcard preview fits the viewport at ${width}px`,
    preview.left >= 0 && preview.right <= preview.inner + 0.5 && preview.scroll <= preview.client + 1,
    `${Math.round(preview.left)}..${Math.round(preview.right)} in ${preview.inner}`)

  check('no page exceptions during the run', page.exceptions.length === 0,
    page.exceptions.slice(0, 2).join(' | '))

  const passed = results.filter((result) => result.pass).length
  console.log(`\n${passed}/${results.length} checks passed`)
  if (passed !== results.length) process.exitCode = 1
}

main()
  .catch((err) => { console.error('probe failed:', err.message); process.exitCode = 1 })
  .finally(async () => {
    edge.kill()
    await sleep(300)
    try { rmSync(profile, { recursive: true, force: true }) } catch {}
    try { rmSync(downloads, { recursive: true, force: true }) } catch {}
  })
