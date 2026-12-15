// scratch/build-log-more-probe.mjs — asserts the second five additions:
// month travel, streak vine, mood stamps, best line, quote card.
//
//   node scratch/build-log-more-probe.mjs [url] [width]

import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const url = process.argv[2] ?? 'http://localhost:4174/build-log/'
const width = Number(process.argv[3] ?? 1440)

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const PORT = 9343
const profile = mkdtempSync(join(tmpdir(), 'oc-more-'))
const downloads = mkdtempSync(join(tmpdir(), 'oc-more-dl-'))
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

const seedRows = (rows) => `(() => {
  localStorage.setItem('build-log.entries.v1', ${JSON.stringify(JSON.stringify(rows))})
  localStorage.removeItem('build-log.rest.v1')
  localStorage.removeItem('build-log.last-export.v1')
})()`

const now = new Date()
const todayKey = keyOf(now)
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
const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 15)
const prevMonthKey = keyOf(prevMonthDate)
const olderDate = new Date(now.getFullYear(), now.getMonth() - 2, 10)
const currentLabel = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(now)
const prevLabel = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(prevMonthDate)

const longText =
  "Today the vine grew a leaf. The calendar turned back to last month, the mood stamps sat beside the date like small weather, and the panda's thought bubble said proud. The best line is marked with a star, the week postcard knows which sentence leads, and the quote card is waiting to be saved. This sentence is deliberately long so the entry clamps to three lines, the reader has something real to open, and the card has enough words to wrap without looking empty."

const yesterdayText = 'The calendar learned to turn its pages.'
const storyRows = [
  {
    id: 'mood-yesterday',
    date: keyOf(back(1)),
    project: 'build-log',
    text: yesterdayText,
    addedAt: at(back(1)),
    mood: 'focused',
  },
  {
    id: 'mood-two',
    date: keyOf(back(2)),
    project: 'jobs-in',
    text: 'A quiet pass over the closing dates.',
    addedAt: at(back(2)),
    mood: 'tired',
  },
  {
    id: 'month-before',
    date: prevMonthKey,
    project: 'build-log',
    text: 'Last month the vine was only a seed.',
    addedAt: at(prevMonthDate),
    mood: 'proud',
  },
  {
    id: 'older',
    date: keyOf(olderDate),
    project: 'skill-blast-film',
    text: 'An older line, outside the week postcard.',
    addedAt: at(olderDate),
  },
]

const flowerRows = Array.from({ length: 7 }, (_, index) => ({
  id: 'flower-' + index,
  date: keyOf(back(index)),
  project: 'build-log',
  text: `Day ${7 - index} of the seven-day vine.`,
  addedAt: at(back(index)),
}))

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

  // --- an empty log starts with a seed ------------------------------------
  const seedState = await evaluate(page, `(() => ({
    vineSeed: document.querySelector('.vine')?.dataset.seed,
    leaves: document.querySelectorAll('.vine__leaf').length,
    flower: document.querySelector('.vine')?.dataset.flower,
    title: document.querySelector('.calendar__title')?.textContent.trim(),
    nextDisabled: document.querySelector('.calendar__arrow[aria-label="Next month"]')?.disabled,
  }))()`)
  check('an empty run draws the vine as a seed',
    seedState.vineSeed === 'true' && seedState.leaves === 0 && seedState.flower === 'false',
    JSON.stringify(seedState))
  check('the calendar opens on the current month', seedState.title === currentLabel, seedState.title ?? '')
  check('next month is disabled on the current month', seedState.nextDisabled === true)

  // --- seeded story --------------------------------------------------------
  await evaluate(page, seedRows(storyRows))
  await reload(page)

  const initial = await evaluate(page, `(() => ({
    title: document.querySelector('.calendar__title')?.textContent.trim(),
    nextDisabled: document.querySelector('.calendar__arrow[aria-label="Next month"]')?.disabled,
    prevExists: !!document.querySelector('.calendar__arrow[aria-label="Previous month"]'),
    leaves: document.querySelectorAll('.vine__leaf').length,
    seed: document.querySelector('.vine')?.dataset.seed,
    flower: document.querySelector('.vine')?.dataset.flower,
    moodButtons: document.querySelectorAll('.composer .mood').length,
    selectedMoods: document.querySelectorAll('.composer .mood[data-selected="true"]').length,
    mascotMood: document.querySelector('.mascot')?.dataset.mood,
    rows: document.querySelectorAll('.entry').length,
  }))()`)
  check('the seeded log shows the current month', initial.title === currentLabel, initial.title ?? '')
  check('the calendar offers a way back and blocks the future',
    initial.prevExists === true && initial.nextDisabled === true)
  check('two days in a row grow two vine leaves',
    initial.leaves === 2 && initial.seed === 'false' && initial.flower === 'false',
    `${initial.leaves} leaves, seed=${initial.seed}`)
  check('the composer offers four mood stamps', initial.moodButtons === 4, String(initial.moodButtons))
  check('no mood is selected before one is picked',
    initial.selectedMoods === 0 && initial.mascotMood === 'none',
    `selected=${initial.selectedMoods}, mascot=${initial.mascotMood}`)
  check('the seeded thread lists four entries', initial.rows === 4, String(initial.rows))

  // --- pick a mood before saving ------------------------------------------
  const picked = await evaluate(page, `(async () => {
    document.querySelector('.composer .mood[data-mood="proud"]').click()
    await new Promise((r) => setTimeout(r, 140))
    const composer = document.querySelector('.composer').getBoundingClientRect()
    const buttons = [...document.querySelectorAll('.composer .mood')].map((button) => {
      const box = button.getBoundingClientRect()
      return { left: box.left, right: box.right, top: box.top, bottom: box.bottom }
    })
    return {
      pressed: document.querySelector('.composer .mood[data-mood="proud"]')?.getAttribute('aria-pressed'),
      selected: document.querySelectorAll('.composer .mood[data-selected="true"]').length,
      mascotMood: document.querySelector('.mascot')?.dataset.mood,
      bubble: !!document.querySelector('.mascot__mood'),
      fresh: document.querySelector('.mascot__mood')?.dataset.fresh,
      inside: buttons.every((box) => box.left >= composer.left - 1 && box.right <= composer.right + 1 && box.top >= composer.top - 1 && box.bottom <= composer.bottom + 1),
    }
  })()`)
  check('picking a mood presses only that stamp',
    picked.pressed === 'true' && picked.selected === 1,
    `pressed=${picked.pressed}, selected=${picked.selected}`)
  check('the panda answers with a thought bubble',
    picked.mascotMood === 'proud' && picked.bubble === true, `mascot=${picked.mascotMood}, bubble=${picked.bubble}`)
  check('a newly picked mood pops the bubble',
    picked.fresh === 'true', String(picked.fresh))
  check(`the mood stamps stay inside the composer at ${width}px`,
    picked.inside === true)

  // --- save with the mood --------------------------------------------------
  const saved = await evaluate(page, `(async () => {
    const area = document.querySelector('.composer__text')
    const setArea = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set
    setArea.call(area, ${JSON.stringify(longText)})
    area.dispatchEvent(new Event('input', { bubbles: true }))
    const input = document.querySelector('.composer__project input')
    const setInput = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    setInput.call(input, 'build-log')
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    document.querySelector('.composer__save').click()
    await new Promise((r) => setTimeout(r, 150))
    const top = document.querySelector('.entry')
    const stored = JSON.parse(localStorage.getItem('build-log.entries.v1') || '[]')
    const todayRow = stored.find((entry) => entry.date === ${JSON.stringify(todayKey)})
    const tile = document.querySelector('.calendar__day[data-date="${todayKey}"]')
    return {
      rows: document.querySelectorAll('.entry').length,
      topMood: top?.dataset.mood,
      chipMood: top?.querySelector('.entry__mood')?.dataset.mood ?? null,
      tileMood: tile?.dataset.mood ?? null,
      dotMood: tile?.querySelector('.calendar__dot')?.dataset.mood ?? null,
      streak: document.querySelector('.streak__now')?.textContent.trim(),
      leaves: document.querySelectorAll('.vine__leaf').length,
      fresh: document.querySelectorAll('.vine__leaf[data-fresh="true"]').length,
      mascotState: document.querySelector('.mascot')?.dataset.state,
      mascotMood: document.querySelector('.mascot')?.dataset.mood,
      selected: document.querySelectorAll('.composer .mood[data-selected="true"]').length,
      savedMood: todayRow?.mood ?? null,
      savedProject: todayRow?.project ?? null,
    }
  })()`)
  check('saving with a mood adds the entry to the thread', saved.rows === 5, String(saved.rows))
  check('the entry carries its mood stamp',
    saved.topMood === 'proud' && saved.chipMood === 'proud', `${saved.topMood}/${saved.chipMood}`)
  check('the calendar day takes the newest mood',
    saved.tileMood === 'proud' && saved.dotMood === 'proud', `${saved.tileMood}/${saved.dotMood}`)
  check('the saved entry stores its mood and project',
    saved.savedMood === 'proud' && saved.savedProject === 'build-log',
    `${saved.savedMood}/${saved.savedProject}`)
  check('the composer clears its mood after saving', saved.selected === 0)
  check('the streak becomes three days and the vine grows a leaf',
    saved.streak === '3 days in a row.' && saved.leaves === 3,
    `${saved.streak} / ${saved.leaves} leaves`)
  check('only the newly grown leaf pops', saved.fresh === 1, String(saved.fresh))
  check('the panda takes over with today\'s mood',
    saved.mascotState === 'logged' && saved.mascotMood === 'proud',
    `${saved.mascotState}/${saved.mascotMood}`)

  // --- edit the mood on an entry ------------------------------------------
  const edited = await evaluate(page, `(async () => {
    document.querySelector('.entry .entry__edit-button').click()
    await new Promise((r) => setTimeout(r, 100))
    const compact = document.querySelectorAll('.entry__edit .mood').length
    document.querySelector('.entry__edit .mood[data-mood="tired"]').click()
    await new Promise((r) => setTimeout(r, 80))
    document.querySelector('.entry__edit-save').click()
    await new Promise((r) => setTimeout(r, 180))
    const top = document.querySelector('.entry')
    const stored = JSON.parse(localStorage.getItem('build-log.entries.v1') || '[]')
    const todayRow = stored.find((entry) => entry.date === ${JSON.stringify(todayKey)})
    return {
      compact,
      topMood: top?.dataset.mood,
      chip: top?.querySelector('.entry__mood')?.getAttribute('title') ?? '',
      savedMood: todayRow?.mood ?? null,
      mascotMood: document.querySelector('.mascot')?.dataset.mood,
      tileMood: document.querySelector('.calendar__day[data-date="${todayKey}"]')?.dataset.mood ?? null,
    }
  })()`)
  check('editing an entry offers the compact mood picker', edited.compact === 4, String(edited.compact))
  check('editing the mood updates the entry, calendar and panda',
    edited.topMood === 'tired' && edited.chip === 'Felt tired' && edited.savedMood === 'tired' && edited.mascotMood === 'tired' && edited.tileMood === 'tired',
    `${edited.topMood} / ${edited.chip} / ${edited.mascotMood}`)

  // --- month travel --------------------------------------------------------
  const travelled = await evaluate(page, `(async () => {
    document.querySelector('.calendar__arrow[aria-label="Previous month"]').click()
    await new Promise((r) => setTimeout(r, 420))
    const tile = document.querySelector('.calendar__day[data-date="${prevMonthKey}"]')
    return {
      title: document.querySelector('.calendar__title')?.textContent.trim(),
      nextDisabled: document.querySelector('.calendar__arrow[aria-label="Next month"]')?.disabled,
      tileExists: !!tile,
      tileFilled: tile?.classList.contains('is-filled') ?? false,
      tileMood: tile?.dataset.mood ?? null,
      filled: document.querySelectorAll('.calendar__day.is-filled').length,
      monthInside: (() => {
        const month = document.querySelector('.calendar__month').getBoundingClientRect()
        const card = document.querySelector('.calendar').getBoundingClientRect()
        return month.left >= card.left && month.right <= card.right
      })(),
    }
  })()`)
  check('the previous arrow walks back to last month',
    travelled.title === prevLabel, travelled.title ?? '')
  check('walking back enables the way forward', travelled.nextDisabled === false)
  check('last month shows its own filled day and mood',
    travelled.tileExists === true && travelled.tileFilled === true && travelled.tileMood === 'proud',
    `filled=${travelled.tileFilled}, mood=${travelled.tileMood}`)
  check(`the month header stays inside the calendar at ${width}px`, travelled.monthInside === true)

  const pickedDay = await evaluate(page, `(async () => {
    document.querySelector('.calendar__day[data-date="${prevMonthKey}"]').click()
    await new Promise((r) => setTimeout(r, 520))
    return {
      daybar: document.querySelector('.daybar')?.textContent.trim() ?? '',
      selected: document.querySelectorAll('.calendar__day.is-selected').length,
      rows: document.querySelectorAll('.entry').length,
      firstText: document.querySelector('.entry__text')?.textContent ?? '',
      composerDate: document.querySelector('.composer__day input')?.value ?? '',
    }
  })()`)
  check('picking a day from last month narrows the thread to it',
    pickedDay.rows === 1 && pickedDay.selected === 1 && pickedDay.firstText.includes('Last month the vine'),
    `${pickedDay.rows} rows, selected=${pickedDay.selected}`)
  check('the day bar names the earlier day and the composer follows it',
    pickedDay.daybar.includes('Reading') && pickedDay.daybar.includes('15') && pickedDay.composerDate === prevMonthKey,
    `${pickedDay.daybar} / ${pickedDay.composerDate}`)

  const returned = await evaluate(page, `(async () => {
    document.querySelector('.calendar__arrow[aria-label="Next month"]').click()
    await new Promise((r) => setTimeout(r, 420))
    return {
      title: document.querySelector('.calendar__title')?.textContent.trim(),
      daybar: !!document.querySelector('.daybar'),
      selected: document.querySelectorAll('.calendar__day.is-selected').length,
      rows: document.querySelectorAll('.entry').length,
      nextDisabled: document.querySelector('.calendar__arrow[aria-label="Next month"]')?.disabled,
    }
  })()`)
  check('coming back to this month clears the earlier day filter',
    returned.title === currentLabel && returned.daybar === false && returned.selected === 0 && returned.rows === 5,
    `${returned.title}, rows=${returned.rows}`)
  check('the way forward locks again on the current month', returned.nextDisabled === true)

  // --- best line -----------------------------------------------------------
  const starred = await evaluate(page, `(async () => {
    const findAll = () => [...document.querySelectorAll('.entry')]
    const target = findAll().find((row) => row.querySelector('.entry__text')?.textContent.includes('calendar learned'))
    target.querySelector('.entry__best').click()
    await new Promise((r) => setTimeout(r, 140))
    const after = findAll().find((row) => row.querySelector('.entry__text')?.textContent.includes('calendar learned'))
    const stored = JSON.parse(localStorage.getItem('build-log.entries.v1') || '[]')
    return {
      pressed: after?.querySelector('.entry__best')?.getAttribute('aria-pressed'),
      best: after?.dataset.best,
      starred: document.querySelectorAll('.entry[data-best="true"]').length,
      saved: stored.find((entry) => entry.id === 'mood-yesterday')?.best === true,
    }
  })()`)
  check('the star marks a line as the best',
    starred.pressed === 'true' && starred.best === 'true' && starred.starred === 1 && starred.saved === true,
    `${starred.pressed}/${starred.best}/${starred.starred}`)

  await evaluate(page, `document.querySelector('.foot__action--postcard').click()`)
  await sleep(450)
  const cardBest = await evaluate(page, `(() => ({
    open: document.querySelector('.postcard-dialog')?.open ?? false,
    label: document.querySelector('.postcard__quote-label')?.textContent.trim() ?? '',
    quote: document.querySelector('.postcard__quote blockquote')?.textContent.trim() ?? '',
  }))()`)
  check('the week postcard leads with the starred line',
    cardBest.open === true && cardBest.label === 'Best line of the week' && cardBest.quote === yesterdayText,
    `${cardBest.label}: ${cardBest.quote.slice(0, 40)}`)

  const unstarred = await evaluate(page, `(async () => {
    const findAll = () => [...document.querySelectorAll('.entry')]
    const target = findAll().find((row) => row.querySelector('.entry__text')?.textContent.includes('calendar learned'))
    target.querySelector('.entry__best').click()
    await new Promise((r) => setTimeout(r, 500))
    return {
      pressed: findAll().find((row) => row.querySelector('.entry__text')?.textContent.includes('calendar learned'))?.querySelector('.entry__best')?.getAttribute('aria-pressed'),
      best: findAll().find((row) => row.querySelector('.entry__text')?.textContent.includes('calendar learned'))?.dataset.best,
      label: document.querySelector('.postcard__quote-label')?.textContent.trim() ?? '',
      quote: document.querySelector('.postcard__quote blockquote')?.textContent.trim() ?? '',
    }
  })()`)
  check('unstarring restores the longest line',
    unstarred.pressed === 'false' && unstarred.best === 'false' && unstarred.label === 'One line from the week' && unstarred.quote.startsWith('Today the vine grew a leaf.'),
    `${unstarred.label}: ${unstarred.quote.slice(0, 40)}`)

  await evaluate(page, `document.querySelector('.postcard__close').click()`)
  await sleep(350)

  // --- quote card from the reader -----------------------------------------
  const readerOpened = await evaluate(page, `(async () => {
    const more = document.querySelector('.entry__more')
    if (more) more.click()
    await new Promise((r) => setTimeout(r, 360))
    const dialog = document.querySelector('.reader')
    const save = document.querySelector('.reader__save')
    const edit = document.querySelector('.reader__edit')
    const dbox = dialog?.getBoundingClientRect()
    const sbox = save?.getBoundingClientRect()
    const ebox = edit?.getBoundingClientRect()
    return {
      hasMore: !!more,
      open: dialog?.open ?? false,
      mood: document.querySelector('.reader__mood')?.textContent.trim() ?? '',
      saveLabel: save?.textContent.trim() ?? '',
      inside: !!dbox && !!sbox && !!ebox
        && sbox.left >= dbox.left && sbox.right <= dbox.right + 1
        && ebox.left >= dbox.left && ebox.right <= dbox.right + 1
        && dialog.scrollWidth <= dialog.clientWidth + 1,
    }
  })()`)
  check('a clipped entry still opens the reader', readerOpened.hasMore === true && readerOpened.open === true)
  check('the reader shows the saved mood', readerOpened.mood === 'Tired', readerOpened.mood)
  check('the reader offers Save card beside Edit', readerOpened.saveLabel === 'Save card', readerOpened.saveLabel)
  check(`the reader actions fit inside the dialog at ${width}px`, readerOpened.inside === true)

  const cardButton = await evaluate(page, `(async () => {
    document.querySelector('.reader__save').click()
    await new Promise((r) => setTimeout(r, 2400))
    return document.querySelector('.reader__save')?.textContent.trim()
  })()`)
  check('Save card draws the card and reports back', cardButton === 'Saved', cardButton ?? '')

  let png = null
  try {
    const file = readdirSync(downloads).find((name) => name.startsWith('build-log-line-') && name.endsWith('.png'))
    if (file) {
      const data = readFileSync(join(downloads, file))
      png = { file, width: data.readUInt32BE(16), height: data.readUInt32BE(20), bytes: data.length }
    }
  } catch {}
  check('the downloaded quote card is a 1080x1350 PNG named for its day',
    png?.width === 1080 && png?.height === 1350 && png?.bytes > 20000 && png?.file === `build-log-line-${todayKey}.png`,
    png ? `${png.file}, ${png.width}x${png.height}, ${png.bytes} B` : 'no file')

  await evaluate(page, `document.querySelector('.reader__close').click()`)
  await sleep(350)

  // --- seven days earn the flower -----------------------------------------
  await evaluate(page, seedRows(flowerRows))
  await reload(page)

  const week = await evaluate(page, `(() => {
    const masthead = document.querySelector('.masthead').getBoundingClientRect()
    const vine = document.querySelector('.vine').getBoundingClientRect()
    const calendar = document.querySelector('.calendar').getBoundingClientRect()
    const month = document.querySelector('.calendar__month').getBoundingClientRect()
    return {
      streak: document.querySelector('.streak__now')?.textContent.trim(),
      longest: document.querySelector('.streak__longest strong')?.textContent.trim(),
      leaves: document.querySelectorAll('.vine__leaf').length,
      flower: document.querySelector('.vine')?.dataset.flower,
      gold: document.querySelector('.vine')?.dataset.gold,
      seed: document.querySelector('.vine')?.dataset.seed,
      flowerNode: !!document.querySelector('.vine__flower'),
      crown: document.querySelector('.mascot')?.dataset.crown,
      vineInside: vine.left >= masthead.left - 0.5 && vine.right <= masthead.right + 0.5,
      monthInside: month.left >= calendar.left && month.right <= calendar.right,
      scroll: document.documentElement.scrollWidth,
      inner: innerWidth,
    }
  })()`)
  check('seven days in a row grow seven leaves',
    week.streak === '7 days in a row.' && week.leaves === 7 && week.seed === 'false',
    `${week.streak} / ${week.leaves} leaves`)
  check('seven days open a flower on the vine',
    week.flower === 'true' && week.flowerNode === true && week.gold === 'false',
    `flower=${week.flower}, gold=${week.gold}`)
  check('the longest run and the crown agree on seven',
    week.longest === '7' && week.crown === 'true', `longest=${week.longest}, crown=${week.crown}`)
  check(`the vine stays inside the masthead at ${width}px`, week.vineInside === true)
  check(`the month header stays inside the calendar at ${width}px`, week.monthInside === true)
  check(`no horizontal overflow at ${width}px`, week.scroll <= week.inner, `${week.scroll} <= ${week.inner}`)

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
    if (process.env.KEEP_DL) console.log(`downloads kept at ${downloads}`)
    else try { rmSync(downloads, { recursive: true, force: true }) } catch {}
  })
