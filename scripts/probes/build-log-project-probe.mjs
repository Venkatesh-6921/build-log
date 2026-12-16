// scratch/build-log-project-probe.mjs — asserts project tags, the filter row
// and JSON import in a real browser.
//
//   node scratch/build-log-project-probe.mjs [url] [width]

import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const url = process.argv[2] ?? 'http://localhost:5173'
const width = Number(process.argv[3] ?? 1440)

const past = new Date()
past.setDate(past.getDate() - 3)
const pastKey = `${past.getFullYear()}-${String(past.getMonth() + 1).padStart(2, '0')}-${String(past.getDate()).padStart(2, '0')}`

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const PORT = 9339
const profile = mkdtempSync(join(tmpdir(), 'oc-projects-'))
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

async function addEntry(page, text, project, date = '') {
  return evaluate(page, `(async () => {
    const setText = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set
    const setInput = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    const area = document.querySelector('.composer__text')
    const field = document.querySelector('.composer__project input')
    setText.call(area, ${JSON.stringify(text)})
    area.dispatchEvent(new Event('input', { bubbles: true }))
    setInput.call(field, ${JSON.stringify(project)})
    field.dispatchEvent(new Event('input', { bubbles: true }))
    if (${JSON.stringify(date)}) {
      const day = document.querySelector('.composer__day input')
      setInput.call(day, ${JSON.stringify(date)})
      day.dispatchEvent(new Event('input', { bubbles: true }))
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    document.querySelector('.composer__save').click()
    await new Promise((r) => setTimeout(r, 320))
    return document.querySelectorAll('.entry').length
  })()`)
}

const rows = (page) => evaluate(page, `[...document.querySelectorAll('.entry')].map((row) => ({
  project: row.querySelector('.entry__project')?.textContent ?? null,
  text: row.querySelector('.entry__text')?.textContent ?? '',
}))`)

const filters = (page) => evaluate(page, `[...document.querySelectorAll('.ledger__name')].map((n) => n.textContent)`)

const ledgerRows = (page) => evaluate(page, `[...document.querySelectorAll('.ledger__row')].map((row) => ({
  name: row.querySelector('.ledger__name')?.textContent ?? null,
  count: row.querySelector('.ledger__count')?.textContent ?? null,
  when: row.querySelector('.ledger__when')?.textContent ?? null,
  active: row.classList.contains('is-active'),
}))`)

const filledDays = (page) => evaluate(page, `document.querySelectorAll('.calendar__day.is-filled').length`)

async function clickFilter(page, label) {
  return evaluate(page, `(async () => {
    [...document.querySelectorAll('.ledger__row')].find((b) => b.querySelector('.ledger__name')?.textContent === ${JSON.stringify(label)})?.click()
    await new Promise((r) => setTimeout(r, 420))
    return [...document.querySelectorAll('.entry')].length
  })()`)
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
    width, height: 900, deviceScaleFactor: 1, mobile: width < 600,
  })

  for (let i = 0; i < 60; i++) {
    if (await evaluate(page, `!!document.querySelector('.composer__text')`)) break
    await sleep(150)
  }
  await evaluate(page, `localStorage.clear()`)
  await page.send('Page.reload')
  await sleep(1200)

  // --- an empty log has no filter row ------------------------------------
  check('empty log shows no project filter', (await filters(page)).length === 0)
  check('empty log has no longest run yet',
    (await evaluate(page, `!!document.querySelector('.streak__longest')`)) === false)
  check('the mascot waits as a red panda until today is logged',
    (await evaluate(page, `document.querySelector('.mascot')?.dataset.animal`)) === 'red-panda')

  // --- tagging -----------------------------------------------------------
  await addEntry(page, 'Built the first version of the build log.', 'build-log')
  const first = await rows(page)
  check('an entry shows its project', first[0]?.project === 'build-log',
    `project: ${first[0]?.project}`)
  check('logging today swaps in the panda',
    (await evaluate(page, `document.querySelector('.mascot')?.dataset.animal`)) === 'panda')

  const longestStart = await evaluate(page, `(() => {
    const node = document.querySelector('.streak__longest')
    const now = document.querySelector('.streak__now')
    return {
      text: node?.textContent ?? '',
      value: node?.dataset.longest ?? null,
      beside: now?.nextElementSibling === node,
      now: now?.textContent ?? '',
    }
  })()`)
  check('the longest run sits beside the current streak',
    longestStart.value === '1' && /Longest 1 day/.test(longestStart.text) &&
      longestStart.beside === true,
    `now: ${longestStart.now}, longest: ${longestStart.text}`)

  const backupStart = await evaluate(page, `(() => {
    const line = document.querySelector('.foot__backup')
    return { text: line?.textContent ?? '', stale: line?.dataset.stale }
  })()`)
  check('the footer says there is no backup yet',
    /never/.test(backupStart.text) && backupStart.stale === 'true',
    `line: ${backupStart.text}`)
  check('the projects section lists All + the project',
    JSON.stringify(await filters(page)) === JSON.stringify(['All projects', 'build-log']))

  await addEntry(page, 'Fixed the date parser in jobs-in.', 'jobs-in')
  await addEntry(page, 'Drew the mascot on paper. No code today.', '', pastKey)
  const tagged = await rows(page)
  check('an untagged entry shows no project label',
    tagged.find((r) => r.text.startsWith('Drew the mascot'))?.project === null)
  check('two projects list alphabetically',
    JSON.stringify(await filters(page)) === JSON.stringify(['All projects', 'build-log', 'jobs-in']),
    JSON.stringify(await filters(page)))

  // --- the section itself ------------------------------------------------
  const ledger = await ledgerRows(page)
  check('the section calls itself Projects',
    (await evaluate(page, `document.querySelector('.ledger__title')?.textContent`)) === 'Projects')
  check('All projects counts every entry, tagged or not', ledger[0]?.count === '3 entries',
    `count: ${ledger[0]?.count}`)
  check('each project row carries its own count',
    ledger.slice(1).every((row) => row.count === '1 entry'),
    JSON.stringify(ledger.slice(1).map((row) => row.count)))
  check('each row says how recent it is',
    ledger.slice(1).every((row) => /today|yesterday|days ago/.test(row.when ?? '')),
    JSON.stringify(ledger.slice(1).map((row) => row.when)))
  check('All projects is the row marked by default', ledger[0]?.active === true)

  const calendar = await evaluate(page, `(() => ({
    title: document.querySelector('.calendar__title')?.textContent ?? null,
    todayMarked: !!document.querySelector('.calendar__day.is-filled.is-today'),
  }))()`)
  check('the month calendar names the month', /^[A-Z][a-z]+ \d{4}$/.test(calendar.title ?? ''),
    `title: ${calendar.title}`)
  check('today is the filled tile', calendar.todayMarked === true)

  // --- search ------------------------------------------------------------
  const search = await evaluate(page, `(async () => {
    const input = document.querySelector('.search__input')
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    setter.call(input, 'mascot')
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise((r) => setTimeout(r, 520))
    return {
      rows: document.querySelectorAll('.entry').length,
      count: document.querySelector('.search__count')?.textContent ?? '',
      every: [...document.querySelectorAll('.entry__text')].every((t) =>
        t.textContent.toLowerCase().includes('mascot')),
    }
  })()`)
  check('search narrows the thread to matching words',
    search.rows === 1 && search.every, `${search.rows} row(s)`)
  check('search says how many it found', /1 found/.test(search.count),
    `count: ${search.count}`)

  const searchClear = await evaluate(page, `(async () => {
    document.querySelector('.search__clear').click()
    await new Promise((r) => setTimeout(r, 180))
    return {
      rows: document.querySelectorAll('.entry').length,
      value: document.querySelector('.search__input').value,
      focused: document.activeElement?.classList.contains('search__input') === true,
    }
  })()`)
  check('clearing search restores the thread and the caret',
    searchClear.rows === 3 && searchClear.value === '' && searchClear.focused,
    `${searchClear.rows} rows`)

  const slash = await evaluate(page, `(async () => {
    document.activeElement.blur()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }))
    await new Promise((r) => setTimeout(r, 60))
    return document.activeElement?.classList.contains('search__input') === true
  })()`)
  check('pressing / jumps to search', slash === true)

  const searchRing = await evaluate(page, `(() => {
    const input = document.querySelector('.search__input')
    const style = getComputedStyle(input)
    return {
      outline: style.outlineStyle,
      shadow: getComputedStyle(document.querySelector('.search')).boxShadow,
    }
  })()`)
  check('the search field draws one ring, not two',
    searchRing.outline === 'none' && searchRing.shadow !== 'none',
    `outline: ${searchRing.outline}`)

  const escaped = await evaluate(page, `(async () => {
    const input = document.querySelector('.search__input')
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    setter.call(input, 'jobs')
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise((r) => setTimeout(r, 520))
    const narrowed = document.querySelectorAll('.entry').length
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await new Promise((r) => setTimeout(r, 520))
    return { narrowed, value: input.value, rows: document.querySelectorAll('.entry').length }
  })()`)
  check('Escape clears the words first',
    escaped.narrowed === 1 && escaped.value === '' && escaped.rows === 3,
    `${escaped.narrowed} narrowed, ${escaped.rows} after`)

  // --- pick a day --------------------------------------------------------
  const dayPick = await evaluate(page, `(async () => {
    const tile = [...document.querySelectorAll('.calendar__day.is-filled')]
      .find((day) => !day.classList.contains('is-today'))
    if (!tile) return { found: false }
    const date = tile.dataset.date
    const count = Number(tile.dataset.count)
    tile.click()
    await new Promise((r) => setTimeout(r, 520))
    return {
      found: true,
      date,
      count,
      selected: document.querySelector('.calendar__day.is-selected')?.dataset.date ?? null,
      pressed: document.querySelector('.calendar__day.is-selected')?.getAttribute('aria-pressed') ?? null,
      dates: [...document.querySelectorAll('.entry__date')].map((node) => node.getAttribute('datetime')),
      bar: document.querySelector('.daybar__text')?.textContent ?? null,
      composerDate: document.querySelector('.composer__day input')?.value ?? null,
    }
  })()`)
  check('picking a filled day narrows to that date',
    dayPick.found && dayPick.selected === dayPick.date &&
      dayPick.dates.length === dayPick.count &&
      dayPick.dates.every((date) => date === dayPick.date),
    `${dayPick.dates?.length} of ${dayPick.count} on ${dayPick.date}`)
  check('the picked day is named and the composer follows it',
    dayPick.pressed === 'true' && /Dec/.test(dayPick.bar ?? '') &&
      dayPick.composerDate === dayPick.date,
    `bar: ${dayPick.bar}, date: ${dayPick.composerDate}`)

  const dayClear = await evaluate(page, `(async () => {
    document.querySelector('.daybar__clear').click()
    await new Promise((r) => setTimeout(r, 520))
    return {
      rows: document.querySelectorAll('.entry').length,
      selected: document.querySelectorAll('.calendar__day.is-selected').length,
      bar: !!document.querySelector('.daybar'),
    }
  })()`)
  check('the whole month comes back with one click',
    dayClear.rows === 3 && dayClear.selected === 0 && dayClear.bar === false,
    `${dayClear.rows} rows`)

  // --- filtering ---------------------------------------------------------
  const habitBefore = await filledDays(page)
  const shownForJobs = await clickFilter(page, 'jobs-in')
  const filtered = await rows(page)
  check('filtering shows only that project', shownForJobs === 1 && filtered[0]?.project === 'jobs-in',
    `${shownForJobs} row(s)`)
  check('the calendar keeps the whole habit', (await filledDays(page)) === habitBefore,
    `${habitBefore} days before, ${await filledDays(page)} after`)
  check('the composer pre-fills with the active project',
    (await evaluate(page, `document.querySelector('.composer__project input').value`)) === 'jobs-in')
  check('the active filter is marked',
    (await evaluate(page, `document.querySelector('.ledger__row.is-active .ledger__name')?.textContent`)) === 'jobs-in')

  await clickFilter(page, 'All projects')
  check('All shows every entry again', (await rows(page)).length === 3)

  // --- retagging ---------------------------------------------------------
  const retagged = await evaluate(page, `(async () => {
    const setInput = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    const row = [...document.querySelectorAll('.entry')]
      .find((r) => r.querySelector('.entry__text')?.textContent.startsWith('Drew the mascot'))
    row.querySelector('.entry__edit-button').click()
    await new Promise((r) => setTimeout(r, 220))
    const field = document.querySelector('.entry__edit-project input')
    setInput.call(field, 'pica-mascot')
    field.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    document.querySelector('.entry__edit-save').click()
    await new Promise((r) => setTimeout(r, 420))
    return {
      filters: [...document.querySelectorAll('.ledger__name')].map((n) => n.textContent),
      label: [...document.querySelectorAll('.entry')]
        .find((r) => r.querySelector('.entry__text')?.textContent.startsWith('Drew the mascot'))
        ?.querySelector('.entry__project')?.textContent ?? null,
    }
  })()`)

  check('editing tags an untagged entry', retagged.label === 'pica-mascot',
    `label: ${retagged.label}`)
  check('the new project joins the filter row',
    JSON.stringify(retagged.filters) ===
      JSON.stringify(['All projects', 'build-log', 'jobs-in', 'pica-mascot']),
    JSON.stringify(retagged.filters))

  // --- filter clears when its last entry goes ----------------------------
  const emptied = await evaluate(page, `(async () => {
    [...document.querySelectorAll('.ledger__row')].find((b) => b.querySelector('.ledger__name')?.textContent === 'pica-mascot').click()
    await new Promise((r) => setTimeout(r, 400))
    document.querySelector('.entry__delete').click()
    await new Promise((r) => setTimeout(r, 700))
    return {
      active: document.querySelector('.ledger__row.is-active .ledger__name')?.textContent,
      filters: [...document.querySelectorAll('.ledger__name')].map((n) => n.textContent),
      rows: document.querySelectorAll('.entry').length,
    }
  })()`)

  check('removing the last entry of a project resets the filter',
    emptied.active === 'All projects', `active: ${emptied.active}`)
  check('the empty project leaves the filter row',
    JSON.stringify(emptied.filters) === JSON.stringify(['All projects', 'build-log', 'jobs-in']),
    JSON.stringify(emptied.filters))
  check('the entries are all still there', emptied.rows === 2, `${emptied.rows} rows`)

  // --- import ------------------------------------------------------------
  const payload = JSON.stringify([
    { id: 'imp-1', date: '2026-12-01', text: 'Imported one.', project: 'pica-mascot', addedAt: 3 },
    { id: 'imp-2', date: '2026-12-02', text: 'Imported two.', addedAt: 4 },
  ])

  const importFile = (json, name) => `(async () => {
    const input = document.querySelector('.foot__actions input[type="file"]')
    const transfer = new DataTransfer()
    transfer.items.add(new File([${JSON.stringify(json)}], ${JSON.stringify(name)}, { type: 'application/json' }))
    input.files = transfer.files
    input.dispatchEvent(new Event('change', { bubbles: true }))
    await new Promise((r) => setTimeout(r, 500))
    return {
      rows: document.querySelectorAll('.entry').length,
      notice: document.querySelector('.foot__notice')?.textContent ?? null,
      status: document.querySelector('.foot__notice')?.getAttribute('role') ?? null,
    }
  })()`

  const imported = await evaluate(page, importFile(payload, 'build-log.json'))
  check('import adds the file\'s entries', imported.rows === 4, `${imported.rows} rows`)
  check('import reports what it added', imported.notice === 'Added 2 entries.', `notice: ${imported.notice}`)
  check('the notice is announced politely', imported.status === 'status')

  const longestAfter = await evaluate(page, `(() => {
    const node = document.querySelector('.streak__longest')
    return {
      text: node?.textContent ?? '',
      value: node?.dataset.longest ?? null,
      now: document.querySelector('.streak__now')?.textContent ?? '',
    }
  })()`)
  check('the longest run counts consecutive days, not just today',
    longestAfter.value === '2' && /Longest 2 days/.test(longestAfter.text),
    `now: ${longestAfter.now}, longest: ${longestAfter.text}`)

  const again = await evaluate(page, importFile(payload, 'build-log.json'))
  check('importing the same file twice adds nothing', again.rows === 4, `${again.rows} rows`)
  check('a duplicate import says so', /nothing new/i.test(again.notice ?? ''), `notice: ${again.notice}`)

  const broken = await evaluate(page, importFile('not json at all', 'notes.json'))
  check('a file that is not an export is refused', broken.rows === 4 && /isn't a Build log export/i.test(broken.notice ?? ''),
    `notice: ${broken.notice}`)

  // --- export carries the tag -------------------------------------------
  const exported = await evaluate(page, `(async () => {
    let blob = null
    const create = URL.createObjectURL
    URL.createObjectURL = (value) => { blob = value; return create.call(URL, value) }
    HTMLAnchorElement.prototype.click = function () {}
    const exportButton = Array.from(document.querySelectorAll('.foot__action')).find((button) => button.textContent.trim() === 'Export JSON')
    exportButton.click()
    await new Promise((r) => setTimeout(r, 150))
    URL.createObjectURL = create
    const text = await blob.text()
    const parsed = JSON.parse(text)
    return {
      count: parsed.length,
      tagged: parsed.filter((e) => e.project).length,
      sample: parsed.find((e) => e.text === 'Imported one.')?.project ?? null,
      ordered: parsed.map((e) => e.date),
    }
  })()`)

  check('export includes every entry', exported.count === 4, `${exported.count} entries`)
  check('export keeps project tags', exported.tagged === 3 && exported.sample === 'pica-mascot',
    `${exported.tagged} tagged`)
  check('export stays oldest first',
    JSON.stringify(exported.ordered) === JSON.stringify([...exported.ordered].sort()))

  const backupAfter = await evaluate(page, `(() => {
    const line = document.querySelector('.foot__backup')
    return { text: line?.textContent ?? '', stale: line?.dataset.stale }
  })()`)
  check('exporting marks today as backed up',
    /today/.test(backupAfter.text) && backupAfter.stale === 'false',
    `line: ${backupAfter.text}, stale: ${backupAfter.stale}`)

  const exportedMarkdown = await evaluate(page, `(async () => {
    let blob = null
    let name = ''
    const create = URL.createObjectURL
    const click = HTMLAnchorElement.prototype.click
    URL.createObjectURL = (value) => { blob = value; return create.call(URL, value) }
    HTMLAnchorElement.prototype.click = function () { name = this.download }
    const button = Array.from(document.querySelectorAll('.foot__action')).find((b) => b.textContent.trim() === 'Export Markdown')
    button.click()
    await new Promise((r) => setTimeout(r, 150))
    URL.createObjectURL = create
    HTMLAnchorElement.prototype.click = click
    const text = await blob.text()
    return {
      name,
      text,
      bullets: text.split('\\n').filter((line) => line.startsWith('- ')).length,
      days: text.split('\\n').filter((line) => /^## \\d{4}-\\d{2}-\\d{2}$/.test(line)).length,
      tagged: text.includes('**pica-mascot**') && text.includes('Imported one.'),
    }
  })()`)

  check('Export Markdown downloads a dated .md file',
    /^build-log-\d{4}-\d{2}-\d{2}\.md$/.test(exportedMarkdown.name),
    `name: ${exportedMarkdown.name}`)
  check('Markdown export lists every entry under its day',
    exportedMarkdown.text.startsWith('# Build log') && exportedMarkdown.bullets === exported.count &&
      exportedMarkdown.days >= 2 && exportedMarkdown.tagged,
    `${exportedMarkdown.bullets} bullets, ${exportedMarkdown.days} days`)

  // --- delete can be undone ----------------------------------------------
  const undo = await evaluate(page, `(async () => {
    const rowsBefore = document.querySelectorAll('.entry').length
    const first = document.querySelector('.entry')
    const text = first.querySelector('.entry__text').textContent
    first.querySelector('.entry__delete').click()
    await new Promise((r) => setTimeout(r, 520))
    const undoButton = document.querySelector('.foot__undo')
    const afterDelete = document.querySelectorAll('.entry').length
    const notice = document.querySelector('.foot__notice')?.textContent ?? ''
    undoButton?.click()
    await new Promise((r) => setTimeout(r, 160))
    return {
      rowsBefore,
      afterDelete,
      afterUndo: document.querySelectorAll('.entry').length,
      hadUndo: !!undoButton,
      notice,
      restored: [...document.querySelectorAll('.entry__text')].some((t) => t.textContent === text),
    }
  })()`)
  check('deleting offers an undo', undo.hadUndo === true && /deleted/i.test(undo.notice),
    `notice: ${undo.notice}`)
  check('delete removes the row', undo.afterDelete === undo.rowsBefore - 1,
    `${undo.rowsBefore} before, ${undo.afterDelete} after`)
  check('undo puts the entry back', undo.afterUndo === undo.rowsBefore && undo.restored === true,
    `${undo.afterUndo} rows, restored: ${undo.restored}`)

  // --- layout ------------------------------------------------------------
  const layout = await evaluate(page, `(() => {
    const now = document.querySelector('.streak__now').getBoundingClientRect()
    const best = document.querySelector('.streak__longest').getBoundingClientRect()
    return {
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      width: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      filterTarget: document.querySelector('.ledger__row').getBoundingClientRect().height,
      projectTarget: document.querySelector('.composer__project input').getBoundingClientRect().height,
      dayTarget: document.querySelector('.calendar__day.is-filled').getBoundingClientRect().height,
      calendarInside: [...document.querySelectorAll('.calendar__day')].every((day) => {
        const box = day.getBoundingClientRect()
        const grid = document.querySelector('.calendar__grid').getBoundingClientRect()
        return box.left >= grid.left - 0.5 && box.right <= grid.right + 0.5
      }),
      streakSameLine: Math.abs(now.top - best.top) < 10 && best.left > now.right,
    }
  })()`)

  check(`no horizontal overflow at ${width}px`, layout.overflow === false,
    `${layout.scrollWidth} of ${layout.width}`)
  check('project input keeps a 44px tap target', layout.projectTarget >= 44,
    `${Math.round(layout.projectTarget)}px`)
  check('a project row keeps a 44px tap target', layout.filterTarget >= 44,
    `${Math.round(layout.filterTarget)}px`)
  check(`a calendar day keeps a 44px tap target at ${width}px`, layout.dayTarget >= 44,
    `${Math.round(layout.dayTarget)}px`)
  check(`every calendar day stays inside its grid at ${width}px`, layout.calendarInside === true)
  check(`the longest stat stays on the streak line at ${width}px`,
    width < 720 || layout.streakSameLine === true)

  // --- a draft survives a reload; a refused save warns -------------------
  await evaluate(page, `localStorage.removeItem('build-log.draft.v1')`)
  const draft = await evaluate(page, `(async () => {
    const area = document.querySelector('.composer__text')
    const setText = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set
    setText.call(area, 'Half a line before closing the tab.')
    area.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise((r) => setTimeout(r, 160))
    return JSON.parse(localStorage.getItem('build-log.draft.v1') || 'null')
  })()`)
  check('a half-written line is kept in storage',
    draft?.text === 'Half a line before closing the tab.', JSON.stringify(draft))

  await page.send('Page.reload')
  await sleep(1200)
  const restored = await evaluate(page, `(() => ({
    text: document.querySelector('.composer__text')?.value ?? '',
    notice: document.querySelector('.foot__notice')?.textContent ?? '',
  }))()`)
  check('the draft comes back after a reload',
    restored.text === 'Half a line before closing the tab.' && /Draft restored/.test(restored.notice),
    `text: ${JSON.stringify(restored.text)}, notice: ${restored.notice}`)

  const cleared = await evaluate(page, `(async () => {
    const area = document.querySelector('.composer__text')
    const setText = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set
    setText.call(area, '')
    area.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise((r) => setTimeout(r, 160))
    return localStorage.getItem('build-log.draft.v1')
  })()`)
  check('emptying the composer clears the saved draft', cleared === null,
    cleared === null ? '' : `still ${cleared.slice(0, 40)}`)

  const refused = await evaluate(page, `(async () => {
    const proto = Storage.prototype
    const original = proto.setItem
    proto.setItem = function (key, value) {
      if (key === 'build-log.entries.v1') throw new DOMException('Quota exceeded', 'QuotaExceededError')
      return original.call(this, key, value)
    }
    const before = document.querySelectorAll('.entry').length
    const area = document.querySelector('.composer__text')
    const setText = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set
    setText.call(area, 'Kept for this session only.')
    area.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise((r) => setTimeout(r, 80))
    document.querySelector('.composer').requestSubmit()
    await new Promise((r) => setTimeout(r, 260))
    const warning = document.querySelector('.foot__warn')
    const result = {
      before,
      rows: document.querySelectorAll('.entry').length,
      warn: warning?.textContent.trim() ?? '',
      role: warning?.getAttribute('role') ?? null,
    }
    proto.setItem = original
    return result
  })()`)
  check('a refused save keeps the entry in the thread and warns',
    refused.rows === refused.before + 1 && /refused to save/i.test(refused.warn) &&
      refused.role === 'status',
    `${refused.before} -> ${refused.rows} rows, warn: ${refused.warn}`)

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
