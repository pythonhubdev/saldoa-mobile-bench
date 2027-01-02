// Static server for every app's web build: brotli for compressible files (quality 11, cached), long-lived caching
// headers off (each run is a cold visit), correct MIME for wasm. Usage: node serve.mjs <dir> <port>
import { createServer } from 'node:http'
import { readFile, stat, readdir } from 'node:fs/promises'
import { brotliCompressSync, constants } from 'node:zlib'
import { extname, join, normalize } from 'node:path'
import { createHash } from 'node:crypto'

const [dir, port] = [process.argv[2], Number(process.argv[3])]
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.wasm': 'application/wasm', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.bin': 'application/octet-stream',
}
const COMPRESS = new Set(['.html', '.js', '.mjs', '.css', '.wasm', '.json', '.webmanifest', '.ttf', '.svg', '.bin'])
const cache = new Map(), etags = new Map()

// Compress every compressible file before listening, so no request ever waits on brotli.
async function warm(d) {
  for (const e of await readdir(d, { withFileTypes: true })) {
    const f = join(d, e.name)
    if (e.isDirectory()) await warm(f)
    else if (COMPRESS.has(extname(f))) cache.set(f, brotliCompressSync(await readFile(f), { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }))
  }
}
await warm(dir)

createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    path = normalize(path).replace(/^(\.\.[/\\])+/, '')
    let file = join(dir, path)
    let s = await stat(file).catch(() => null)
    if (s?.isDirectory()) { file = join(file, 'index.html'); s = await stat(file).catch(() => null) }
    if (!s) { res.writeHead(404); return res.end('not found') }
    const ext = extname(file)
    // CACHE=1 (warm-load servers): index.html revalidates, everything else is cacheable for a year, as a production
// static host with hashed assets would serve it. Default: no-store, so every visit is cold.
    const cacheable = process.env.CACHE === '1'
    const headers = { 'content-type': MIME[ext] ?? 'application/octet-stream',
      'cache-control': !cacheable ? 'no-store' : ext === '.html' || (process.env.HASHED === '1' && !/\.[0-9a-f]{8,}\./i.test(file)) ? 'no-cache' : 'public, max-age=31536000, immutable' }
    // COI=1 (Flutter max): cross-origin isolated, so skwasm can run multi-threaded (docs.flutter.dev/to/wasm).
    // HASHED=1 with CACHE=1: only content-hashed files are immutable; unhashed ones revalidate (Flutter's guidance).
    if (process.env.COI === '1') { headers['cross-origin-opener-policy'] = 'same-origin'; headers['cross-origin-embedder-policy'] = 'credentialless' }
    let body = await readFile(file)
    // Validator, as any static host sends: a 'no-cache' file that has not changed is answered 304 without a body.
    if (cacheable) {
      if (!etags.has(file)) etags.set(file, `"${createHash('sha256').update(body).digest('hex').slice(0, 16)}"`)
      headers.etag = etags.get(file)
      if (req.headers['if-none-match'] === headers.etag) { delete headers['content-type']; res.writeHead(304, headers); return res.end() }
    }
    if (COMPRESS.has(ext) && /\bbr\b/.test(req.headers['accept-encoding'] ?? '')) {
      if (!cache.has(file)) cache.set(file, brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }))
      body = cache.get(file)
      headers['content-encoding'] = 'br'
    }
    headers['content-length'] = body.length
    res.writeHead(200, headers)
    res.end(body)
  } catch (e) { res.writeHead(500); res.end(String(e)) }
}).listen(port, '127.0.0.1', () => console.log(`serving ${dir} on ${port}`))
