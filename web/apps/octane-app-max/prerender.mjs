// Saves the server-rendered "/" as a static page, as the other web builds are served: the stylesheet goes inside the page
// and every script the page needs is preloaded. Usage: node prerender.mjs <port>
import { spawn } from 'node:child_process'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
const port = process.argv[2] ?? '4699', out = 'dist/client/', srv = spawn('node', ['dist/server/entry.js'], { env: { ...process.env, PORT: port }, stdio: 'ignore' })
try {
  let s
  for (let i = 0; i < 50 && !s; i++) s = await fetch(`http://127.0.0.1:${port}/`).then(r => r.ok ? r.text() : undefined, () => new Promise(r => setTimeout(r, 200)))
  if (!s?.includes('Log in')) throw new Error('no server-rendered page')
  const files = readdirSync(out + 'assets'), css = files.filter(f => f.endsWith('.css')), js = files.filter(f => f.endsWith('.js'))
  s = s.replace(/<link rel="(stylesheet|modulepreload)"[^>]*>\s*/g, '')
  s = s.replace('</head>', () => `<style>${css.map(f => readFileSync(`${out}assets/${f}`, 'utf8')).join('')}</style>${js.map(f => `<link rel="modulepreload" href="/assets/${f}">`).join('')}</head>`)
  writeFileSync(out + 'index.html', s); console.log(`page ${s.length} chars, ${css.length} sheet inlined, ${js.length} scripts preloaded`)
} finally { srv.kill() }
