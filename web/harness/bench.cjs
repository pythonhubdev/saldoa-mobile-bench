// Saldoa web benchmark harness: SPEC2's Welcome, Home and Activity in each framework's web build, in Chromium.
//
//   node bench.cjs --apps apps.json --rounds 5 --out results/run1.jsonl [--cpu 4] [--channel chrome]
//
// apps.json: [{ "name": "tanstack", "url": "http://127.0.0.1:4101/" }, ...]. Each app is served by serve.mjs
// (brotli, no caching), warmed once before measuring so compression is never on the clock.
//
// Every run is a fresh browser (cold process, empty cache), phone viewport 393x852 at 3x with touch, CPU slowed by
// --cpu (default 4x, Lighthouse's mobile setting). App order is shuffled every round (seeded; the seed is in the rows).
//
// Per app per round, four runs (--phases picks some):
//   1. load: network as Lighthouse's mobile preset (150 ms RTT, 1.6 Mbit/s down, 750 kbit/s up). Bytes on the wire,
//      FCP, LCP, welcome_ready (the app's marker, then the next frame).
//   1b. warm load (warm): a repeat visit with the HTTP and code caches filled; same throttling as load.
//   2. first working tap: no network throttling; Log in is tapped every 50 ms from navigation until home_ready.
//      The time of the tap that worked is when the page first became usable.
//   3. interactions (traced): Log in; Hide amounts x20 (900 ms apart); Activity tab; filter chips x20 (All, Money out,
//      Money in, To review, cycling, 900 ms apart, ends on All); scrolls; memory.
//      Per tap, from Chrome's own frame pipeline (PipelineReporter, EventLatency): input -> first presented frame,
//      and input -> last presented frame before 250 ms of stillness (catches work pushed to later frames).
//      Scrolls: touch flings at 3,000 / 8,000 / 15,000 px/s (4 each, alternating down/up) then 4 slow drags; dropped
//      frames over presented+dropped, and frames Chrome flagged as missing content (checkerboard).
//      Memory: renderer + GPU process RSS after the scrolls, and the JS heap.
const { chromium } = require('playwright')
const fs = require('fs')
const { execFileSync } = require('child_process')

const argv = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => (v.startsWith('--') ? a.concat([[v.slice(2), all[i + 1]]]) : a), []))
const APPS = JSON.parse(fs.readFileSync(argv.apps, 'utf8')).filter((a) => !argv.only || argv.only.split(',').includes(a.name))
const ROUNDS = Number(argv.rounds ?? 5)
const CPU = Number(argv.cpu ?? 4)
const OUT = argv.out ?? 'results/run.jsonl'
const SEED = Number(argv.seed ?? Date.now() % 100000)
// --phases: which runs to do per app per round (default all): load, warm, first_tap, interact.
const PHASES = (argv.phases ?? 'load,warm,first_tap,interact').split(',')
const W = 393, H = 852
// --blank 1: after the memory reading, a separate, untraced scroll pass (same flings and drags) recorded by screencast;
// blank_frames.py counts frames showing the list's #FF00FF background (rows not drawn). Off by default, so runs
// without it match run 6.
const BLANK = argv.blank === '1'

// Tap points, the same for every app (SPEC2 layout; checked on each app's screenshots).
const COL = (W - 32 - 8) / 2.4
const P = {
  logIn: [16 + COL * 1.4 + 8 + COL / 2, H - 32 - 28],
  eye: [W - 130, 28],
  activityTab: [(W - 8) / 5 * 1.5 + 4, H - 30],
  chips: [[36, 140], [107, 140], [196, 140], [304, 140]],
  list: [W / 2, 600],
  ...(argv.points ? JSON.parse(argv.points) : {}),
}

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32) }
function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const median = (xs) => { const s = xs.filter((x) => x != null).sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null }
const pct = (xs, p) => { const s = xs.filter((x) => x != null).sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null }

// Marker hook: console.log('SALDOABENCH x') records performance.now() and the end of the next frame.
const INIT = `(() => {
  // Markers may be logged from a same-origin child frame (NSH runs its app in an about:blank iframe) and as a later
  // argument (NSH Rust logs '[nsh]', 'SALDOABENCH x'): record them all on the top window, on its clock.
  let top = window; try { if (window.top && window.top.document) top = window.top } catch {}
  if (top === window) window.__bench = { marks: {}, lcp: null };
  const log = console.log.bind(console);
  console.log = (...a) => {
    const B = top.__bench;
    const m = a.map((x) => String(x ?? '')).join(' ').match(/SALDOABENCH (\\w+)/);
    if (B && m && !B.marks[m[1]]) {
      const at = top.performance.now();
      B.marks[m[1]] = { at };
      top.requestAnimationFrame(() => top.setTimeout(() => { B.marks[m[1]].frame = top.performance.now() }, 0));
    }
    return log(...a);
  };
  if (top === window) try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__bench.lcp = e.startTime }).observe({ type: 'largest-contentful-paint', buffered: true }) } catch {}
})();`

async function launch() {
  const browser = await chromium.launch({ channel: argv.channel || undefined, args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan'] })
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })
  await context.addInitScript(INIT)
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU })
  return { browser, context, page, cdp }
}

const marks = (page) => page.evaluate(() => window.__bench.marks)
async function waitMark(page, name, timeout = 60000) {
  const t0 = Date.now()
  while (Date.now() - t0 < timeout) { const m = await marks(page); if (m[name]?.frame) return m[name]; await sleep(20) }
  return null
}
async function tap(cdp, [x, y]) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}

// Initial code size: every JS (and wasm) file that finished loading before welcome_ready, re-fetched off the clock and
// gzipped at level 9, so every build is sized the same way whatever the server sends (serve.mjs sends brotli-11).
async function initialCode(list) {
  const seen = new Set(), out = { initial_js_files: 0, initial_js_raw: 0, initial_js_gzip: 0, initial_wasm_raw: 0, initial_wasm_gzip: 0 }
  for (const { k, url } of list) {
    if (seen.has(url)) continue; seen.add(url)
    try {
      const buf = Buffer.from(await (await fetch(url)).arrayBuffer())
      const gz = require('zlib').gzipSync(buf, { level: 9 }).length
      if (k === 'js') { out.initial_js_files++; out.initial_js_raw += buf.length; out.initial_js_gzip += gz } else { out.initial_wasm_raw += buf.length; out.initial_wasm_gzip += gz }
    } catch {}
  }
  return out
}

async function loadRun(app) {
  const { browser, page, cdp } = await launch()
  try {
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1638.4 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 })
    let bytes = 0, requests = 0
    const kinds = new Map(), done = [] // initial code: JS and wasm responses finished before welcome_ready
    cdp.on('Network.responseReceived', (e) => { const m = e.response.mimeType || ''; const k = /javascript|ecmascript/.test(m) ? 'js' : /wasm/.test(m) ? 'wasm' : null; if (k && /^https?:/.test(e.response.url)) kinds.set(e.requestId, { k, url: e.response.url }) })
    cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; requests++; if (kinds.has(e.requestId)) done.push(kinds.get(e.requestId)) })
    await page.goto(app.url, { waitUntil: 'commit', timeout: 180000 })
    const w = await waitMark(page, 'welcome_ready', 180000)
    const initial = done.slice()
    await sleep(3000)
    const r = await page.evaluate(() => ({ fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null, lcp: window.__bench.lcp }))
    await browser.close()
    return { welcome_ready_ms: w?.frame ?? null, fcp_ms: r.fcp, lcp_ms: r.lcp, bytes, requests, ...(await initialCode(initial)) }
  } finally { await browser.close().catch(() => {}) }
}

// Warm load: same throttling as the cold load, but a repeat visit. The app is served with caching on (serve.mjs
// CACHE=1 on port + 100: index.html revalidated, every other file cacheable for a year), loaded once to fill the
// HTTP cache and Chrome's script/wasm code cache, left idle 5 s, then opened again from about:blank and measured.
const warmUrl = (app) => app.warm_url ?? app.url.replace(/:(\d+)\//, (_, p) => `:${Number(p) + 100}/`)
async function warmRun(app) {
  const { browser, page, cdp } = await launch()
  try {
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1638.4 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 })
    const url = warmUrl(app)
    await page.goto(url, { waitUntil: 'commit', timeout: 180000 })
    if (!(await waitMark(page, 'welcome_ready', 180000))) throw new Error('priming visit: no welcome_ready')
    await sleep(5000)
    await page.goto('about:blank')
    let bytes = 0, requests = 0, cached = 0
    cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; requests++ })
    cdp.on('Network.requestServedFromCache', () => { cached++ })
    await page.goto(url, { waitUntil: 'commit', timeout: 180000 })
    const w = await waitMark(page, 'welcome_ready', 180000)
    await sleep(3000)
    const r = await page.evaluate(() => ({ fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null, lcp: window.__bench.lcp }))
    return { welcome_ready_ms: w?.frame ?? null, fcp_ms: r.fcp, lcp_ms: r.lcp, bytes, requests, from_cache: cached }
  } finally { await browser.close() }
}

async function firstTapRun(app) {
  const { browser, page, cdp } = await launch()
  try {
    const nav = page.goto(app.url, { waitUntil: 'commit', timeout: 60000 })
    await nav
    const t0 = Date.now()
    const taps = []
    while (Date.now() - t0 < 60000) {
      const at = await page.evaluate(() => performance.now()).catch(() => null)
      await tap(cdp, P.logIn).catch(() => {})
      if (at != null) taps.push(at)
      await sleep(50)
      const m = await marks(page).catch(() => ({}))
      if (m.home_ready) {
        const worked = taps.filter((t) => t <= m.home_ready.at).pop()
        return { first_working_tap_ms: worked ?? null, home_after_tap_ms: worked != null ? m.home_ready.at - worked : null }
      }
    }
    return { first_working_tap_ms: null }
  } finally { await browser.close() }
}

// Frames from the renderer's PipelineReporter slices: presented (end time) and dropped.
function frames(events, pid) {
  const begins = new Map(), out = []
  for (const e of events) {
    if (e.name !== 'PipelineReporter' || e.pid !== pid) continue
    const key = e.id2?.local ?? e.id
    if (e.ph === 'b') begins.set(key, e)
    else if (e.ph === 'e' && begins.has(key)) {
      const b = begins.get(key); begins.delete(key)
      const fr = b.args?.frame_reporter ?? {}
      out.push({ start: b.ts, end: e.ts, state: fr.state, missing: !!fr.has_missing_content })
    }
  }
  return out.sort((a, b) => a.end - b.end)
}
const presented = (f) => f.state === 'STATE_PRESENTED_ALL' || f.state === 'STATE_PRESENTED_PARTIAL'

function tapLatency(frs, t) {
  const after = frs.filter((f) => presented(f) && f.end > t && f.end < t + 900e3)
  if (!after.length) return { first: null, settle: null }
  let last = after[0]
  for (const f of after.slice(1)) { if (f.end - last.end >= 250e3) break; last = f }
  return { first: (after[0].end - t) / 1000, settle: (last.end - t) / 1000 }
}

async function processMemory(cdp) {
  try {
    const info = await cdp.send('SystemInfo.getProcessInfo')
    let renderer = 0, gpu = 0
    for (const p of info.processInfo) {
      if (p.type !== 'renderer' && p.type !== 'GPU') continue
      const kb = Number(execFileSync('ps', ['-o', 'rss=', '-p', String(p.id)]).toString().trim() || 0)
      if (p.type === 'renderer') renderer += kb; else gpu += kb
    }
    return { renderer_rss_mb: Math.round(renderer / 1024), gpu_rss_mb: Math.round(gpu / 1024) }
  } catch (e) { return { memory_error: String(e).slice(0, 200) } }
}

// Blank rows by sentinel: screencast the same flings and drags and count frames with magenta on screen.
async function blankPass(page, cdp) {
  const dir = fs.mkdtempSync(require('path').join(require('os').tmpdir(), 'saldoa-blank-'))
  let kind = 'idle', n = 0
  cdp.on('Page.screencastFrame', (f) => {
    fs.writeFileSync(`${dir}/${kind}__${String(n++).padStart(5, '0')}.jpg`, Buffer.from(f.data, 'base64'))
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
  })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: W, maxHeight: H, everyNthFrame: 1 })
  await sleep(500)
  for (const speed of [3000, 8000, 15000]) for (let i = 0; i < 4; i++) {
    kind = 'fling'
    await cdp.send('Input.synthesizeScrollGesture', { x: P.list[0], y: P.list[1], yDistance: i % 2 ? 1200 : -1200, speed, gestureSourceType: 'touch', preventFling: false, repeatCount: 1 })
    await sleep(2500)
  }
  for (let i = 0; i < 4; i++) {
    kind = 'drag'
    await cdp.send('Input.synthesizeScrollGesture', { x: P.list[0], y: P.list[1], yDistance: i % 2 ? 600 : -600, speed: 400, gestureSourceType: 'touch', preventFling: true })
    await sleep(800)
  }
  kind = 'idle'
  await cdp.send('Page.stopScreencast'); await sleep(300)
  try {
    const py = process.env.PY || 'python3'
    return JSON.parse(execFileSync(py, [require('path').join(__dirname, 'blank_frames.py'), dir]).toString())
  } catch (e) { return { error: String(e).slice(0, 200) } } finally { if (!process.env.KEEP_BLANK) fs.rmSync(dir, { recursive: true, force: true }) }
}

async function interactionRun(app) {
  const { browser, page, cdp } = await launch()
  try {
    await page.goto(app.url, { waitUntil: 'commit', timeout: 60000 })
    if (!(await waitMark(page, 'welcome_ready'))) throw new Error('no welcome_ready')
    await sleep(3000)
    const browserCdp = await browser.newBrowserCDPSession()
    await browser.startTracing(page, { categories: ['benchmark', 'input', 'latencyInfo', 'disabled-by-default-devtools.timeline.frame', 'cc'] })
    const steps = [] // [kind, perfNow before the tap]
    const now = () => page.evaluate(() => performance.now())
    const t = async (kind, pt) => { steps.push([kind, await now()]); await tap(cdp, pt) }

    await t('log_in', P.logIn)
    const home = await waitMark(page, 'home_ready')
    await sleep(1500)
    for (let i = 0; i < 20; i++) { await t('eye', P.eye); await sleep(900) }
    await t('activity_tab', P.activityTab)
    const activity = await waitMark(page, 'activity_ready')
    await sleep(1500)
    const order = [1, 2, 3, 0]
    for (let i = 0; i < 20; i++) { await t('chip', P.chips[order[i % 4]]); await sleep(900) }
    await sleep(1000)
    const scrolls = []
    for (const speed of [3000, 8000, 15000]) {
      for (let i = 0; i < 4; i++) {
        const t0 = await now()
        await cdp.send('Input.synthesizeScrollGesture', { x: P.list[0], y: P.list[1], yDistance: i % 2 ? 1200 : -1200, speed, gestureSourceType: 'touch', preventFling: false, repeatCount: 1 })
        await sleep(2500)
        scrolls.push({ kind: `fling_${speed}`, t0, t1: await now() })
      }
    }
    for (let i = 0; i < 4; i++) {
      const t0 = await now()
      await cdp.send('Input.synthesizeScrollGesture', { x: P.list[0], y: P.list[1], yDistance: i % 2 ? 600 : -600, speed: 400, gestureSourceType: 'touch', preventFling: true })
      await sleep(800)
      scrolls.push({ kind: 'drag', t0, t1: await now() })
    }
    const buf = await browser.stopTracing()
    await sleep(2000)
    const mem = await processMemory(browserCdp)
    const blank = BLANK ? await blankPass(page, cdp) : undefined
    const heap = await cdp.send('Performance.enable').then(() => cdp.send('Performance.getMetrics')).then((m) => Math.round((m.metrics.find((x) => x.name === 'JSHeapUsedSize')?.value ?? 0) / 1048576)).catch(() => null)

    // Align the page clock to trace time through the taps' own input events.
    const events = JSON.parse(buf.toString()).traceEvents
    const inputs = events.filter((e) => e.name === 'EventLatency' && e.ph === 'b' && e.args?.event_latency?.event_type === 'TOUCH_RELEASED').map((e) => ({ ts: e.ts, pid: e.pid })).sort((a, b) => a.ts - b.ts)
    const pid = inputs[0]?.pid
    const frs = frames(events, pid)
    const tapRows = steps.map(([kind], i) => ({ kind, ...(inputs[i] ? tapLatency(frs, inputs[i].ts) : { first: null, settle: null }) }))
    // perf.now -> trace µs offset from the first tap.
    const off = inputs[0] ? inputs[0].ts - steps[0][1] * 1000 : 0
    const scrollRows = scrolls.map((s) => {
      const win = frs.filter((f) => f.end >= s.t0 * 1000 + off && f.end <= s.t1 * 1000 + off)
      const pres = win.filter(presented).length, dropped = win.filter((f) => f.state === 'STATE_DROPPED').length
      return { kind: s.kind, presented: pres, dropped, missing: win.filter((f) => presented(f) && f.missing).length }
    })
    const by = (k) => tapRows.filter((r) => r.kind === k)
    const sum = (rows, k) => rows.reduce((a, r) => a + r[k], 0)
    const scrollSum = (pre) => { const r = scrollRows.filter((x) => x.kind.startsWith(pre)); const p = sum(r, 'presented'), d = sum(r, 'dropped'); return { presented: p, dropped: d, dropped_pct: p + d ? +(100 * d / (p + d)).toFixed(2) : null, missing_frames: sum(r, 'missing') } }
    return {
      log_in_to_home_ms: home ? +(home.frame - steps[0][1]).toFixed(1) : null,
      tab_to_activity_ms: activity ? +(activity.frame - steps.find((s) => s[0] === 'activity_tab')[1]).toFixed(1) : null,
      eye_first_p50: median(by('eye').map((r) => r.first)), eye_first_p95: pct(by('eye').map((r) => r.first), 0.95),
      eye_settle_p50: median(by('eye').map((r) => r.settle)), eye_settle_p95: pct(by('eye').map((r) => r.settle), 0.95),
      chip_first_p50: median(by('chip').map((r) => r.first)), chip_first_p95: pct(by('chip').map((r) => r.first), 0.95),
      chip_settle_p50: median(by('chip').map((r) => r.settle)), chip_settle_p95: pct(by('chip').map((r) => r.settle), 0.95),
      fling: scrollSum('fling'), drag: scrollSum('drag'),
      ...mem, js_heap_mb: heap, ...(blank ? { blank } : {}), taps_matched: Math.min(inputs.length, steps.length) + '/' + steps.length,
    }
  } finally { await browser.close() }
}

;(async () => {
  fs.mkdirSync(require('path').dirname(OUT), { recursive: true })
  for (const a of APPS) { for (let i = 0; i < 2; i++) { await fetch(a.url).catch(() => {}); if (PHASES.includes('warm')) await fetch(warmUrl(a)).catch(() => {}) } } // warm the server's brotli cache
  const r = rng(SEED)
  const vb = await chromium.launch({ channel: argv.channel || undefined }); const browserVersion = vb.version(); await vb.close()
  const host = { platform: process.platform, cpu_throttle: CPU, chromium: chromium.name(), browser_version: browserVersion, channel: argv.channel ?? null, seed: SEED }
  for (let round = Number(argv['first-round'] ?? 0); round < ROUNDS; round++) {
    for (const app of shuffle(APPS, r)) {
      const row = { app: app.name, round, ...host, at: new Date().toISOString() }
      for (const [k, fn] of [['load', loadRun], ['warm', warmRun], ['first_tap', firstTapRun], ['interact', interactionRun]].filter(([k]) => PHASES.includes(k))) {
        try { row[k] = await fn(app) } catch (e) { row[k] = { error: String(e).slice(0, 300) } }
      }
      fs.appendFileSync(OUT, JSON.stringify(row) + '\n')
      console.log(round, app.name, JSON.stringify(row.load), JSON.stringify(row.warm), JSON.stringify(row.first_tap), String(JSON.stringify(row.interact)).slice(0, 400))
    }
  }
})()
