// Untimed function check for a new web build, before it joins a timed run. Same browser setup, tap points, scroll
// gestures, marker hook and magenta count as bench.cjs, but nothing is timed or ranked; it answers "does the harness
// work on this build?". Writes screenshots and a JSON report.
//   node check_app.cjs --url http://127.0.0.1:4115/ --name flutter --out <dir> [--channel chrome]
const { chromium } = require('playwright')
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process')
const argv = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => (v.startsWith('--') ? a.concat([[v.slice(2), all[i + 1]]]) : a), []))
const W = 393, H = 852, COL = (W - 32 - 8) / 2.4
const P = { logIn: [16 + COL * 1.4 + 8 + COL / 2, H - 32 - 28], eye: [W - 130, 28], activityTab: [(W - 8) / 5 * 1.5 + 4, H - 30],
  chips: [[36, 140], [107, 140], [196, 140], [304, 140]], list: [W / 2, 600] }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const INIT = `(() => {
  let top = window; try { if (window.top && window.top.document) top = window.top } catch {}
  if (top === window) window.__bench = { marks: {} };
  const log = console.log.bind(console);
  console.log = (...a) => { const B = top.__bench; const m = a.map((x) => String(x ?? '')).join(' ').match(/SALDOABENCH (\\w+)/);
    if (B && m && !B.marks[m[1]]) B.marks[m[1]] = { at: top.performance.now() }; return log(...a) };
})();`
const PY = process.env.PY || 'python3'
const magenta = (file) => Number(execFileSync(PY, ['-c', `import numpy as np;from PIL import Image
a=np.asarray(Image.open('${file}').convert('RGB')).astype(int);print(100*((a[...,0]>200)&(a[...,1]<90)&(a[...,2]>200)).mean())`]).toString())
const differs = (a, b) => !fs.readFileSync(a).equals(fs.readFileSync(b))

;(async () => {
  const out = argv.out; fs.mkdirSync(out, { recursive: true })
  const browser = await chromium.launch({ channel: argv.channel || undefined, args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan'] })
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })
  await ctx.addInitScript(INIT)
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page), bcdp = await browser.newBrowserCDPSession()
  const r = { name: argv.name, browser: browser.version(), errors: [], console: [] }
  page.on('pageerror', (e) => r.errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') r.console.push(`${m.type()}: ${m.text()}`.slice(0, 300)) })
  const files = []
  await cdp.send('Network.enable')
  cdp.on('Network.responseReceived', (e) => files.push({ url: e.response.url.replace(/^https?:\/\/[^/]+/, ''), mime: e.response.mimeType, status: e.response.status, t: e.timestamp }))
  const marks = () => page.evaluate(() => window.__bench.marks)
  const waitMark = async (n, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if ((await marks())[n]) return true; await sleep(50) } return false }
  const tap = async ([x, y]) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }) }
  const shot = async (n) => { const f = path.join(out, `${argv.name}-${n}.png`); await page.screenshot({ path: f }); return f }
  const fling = (dy, speed) => cdp.send('Input.synthesizeScrollGesture', { x: P.list[0], y: P.list[1], yDistance: dy, speed, gestureSourceType: 'touch', preventFling: false })
  const drag = (dy) => cdp.send('Input.synthesizeScrollGesture', { x: P.list[0], y: P.list[1], yDistance: dy, speed: 400, gestureSourceType: 'touch', preventFling: true })

  await page.goto(argv.url, { waitUntil: 'commit' })
  r.welcome_marker = await waitMark('welcome_ready')
  const wAt = (await marks()).welcome_ready?.at
  await sleep(2500)
  r.page = await page.evaluate(() => ({ crossOriginIsolated, sab: typeof SharedArrayBuffer !== 'undefined', reloads: performance.getEntriesByType('navigation')[0]?.type,
    fcp: !!performance.getEntriesByName('first-contentful-paint')[0] }))
  const navStart = files.length ? files[0].t : 0
  r.initial_files = files.filter((f) => /javascript|wasm|font|octet/.test(f.mime) || /\.(ttf|woff2|wasm|m?js)$/.test(f.url)).map((f) => ({ ...f, t: undefined, before_welcome: wAt == null ? null : (f.t - navStart) * 1000 <= wAt + 50 }))
  r.shots = { welcome: await shot('welcome') }
  await tap(P.logIn); r.home_marker = await waitMark('home_ready', 10000); await sleep(1200); r.shots.home = await shot('home')
  await tap(P.eye); await sleep(800); r.shots.hidden = await shot('home-hidden'); r.eye_tap_changed_screen = differs(r.shots.home, r.shots.hidden)
  await tap(P.eye); await sleep(500)
  await tap(P.activityTab); r.activity_marker = await waitMark('activity_ready', 10000); await sleep(1500); r.shots.activity = await shot('activity')
  r.magenta_at_rest_pct = magenta(r.shots.activity)
  r.chips = []
  let prev = r.shots.activity
  for (const [i, c] of [1, 2, 3, 0].entries()) { await tap(P.chips[c]); await sleep(900); const f = await shot(`chip${i + 1}`); r.chips.push(differs(prev, f)); prev = f }
  await fling(-1200, 8000); await sleep(2500); r.shots.scrolled = await shot('activity-scrolled'); r.fling_scrolled = differs(prev, r.shots.scrolled)
  r.magenta_after_fling_pct = magenta(r.shots.scrolled)
  await drag(600); await sleep(800); const d = await shot('activity-dragged'); r.drag_scrolled = differs(r.shots.scrolled, d)

  // Magenta count: the same screencast and blank_frames.py as bench.cjs --blank 1, on a short fling set; then a
  // control: a magenta band laid over the page must be counted in every frame (the count reads the composited screen).
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'saldoa-check-'))
  let kind = 'fling', n = 0
  cdp.on('Page.screencastFrame', (f) => { fs.writeFileSync(`${dir}/${kind}__${String(n++).padStart(5, '0')}.jpg`, Buffer.from(f.data, 'base64')); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}) })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: W, maxHeight: H, everyNthFrame: 1 })
  for (const s of [3000, 15000]) for (const dy of [-1200, 1200]) { await fling(dy, s); await sleep(2500) }
  kind = 'drag'; await drag(-600); await drag(600)
  kind = 'control'
  await page.evaluate(() => { const d = document.createElement('div'); d.id = 'mag'; d.style.cssText = 'position:fixed;left:0;right:0;top:400px;height:60px;background:#FF00FF;z-index:2147483647;pointer-events:none'; document.body.appendChild(d) })
  await fling(-1200, 3000); await sleep(1500)
  await cdp.send('Page.stopScreencast'); await sleep(300)
  r.blank = JSON.parse(execFileSync(PY, [path.join(__dirname, 'blank_frames.py'), dir]).toString())
  fs.rmSync(dir, { recursive: true, force: true })
  await page.evaluate(() => document.getElementById('mag')?.remove())

  // Memory: the same reading as bench.cjs (renderer and GPU process RSS).
  try {
    const info = await bcdp.send('SystemInfo.getProcessInfo'); let rend = 0, gpu = 0
    for (const p of info.processInfo) { if (p.type !== 'renderer' && p.type !== 'GPU') continue; const kb = Number(execFileSync('ps', ['-o', 'rss=', '-p', String(p.id)]).toString().trim() || 0); if (p.type === 'renderer') rend += kb; else gpu += kb }
    r.memory = { renderer_rss_mb: Math.round(rend / 1024), gpu_rss_mb: Math.round(gpu / 1024) }
  } catch (e) { r.memory = { error: String(e).slice(0, 200) } }
  await browser.close()
  fs.writeFileSync(path.join(out, `${argv.name}-check.json`), JSON.stringify(r, null, 1))
  console.log(JSON.stringify({ ...r, initial_files: r.initial_files.length, shots: undefined, console: r.console.slice(0, 5) }, null, 1))
})().catch((e) => { console.error(e); process.exit(1) })
