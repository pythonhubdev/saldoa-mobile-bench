import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Max-optimised variant of ../tanstack (same app). Vite+ core (Rolldown) with:
// - a modern target (Chrome/Safari/Firefox versions that run WebGPU-era code; no down-levelling),
// - Lightning CSS for CSS minification and no modulepreload polyfill (every target supports it natively),
// - React Compiler, as in the baseline.
export default defineConfig({
  build: {
    target: ['es2024', 'chrome120', 'safari17.4', 'firefox125'],
    cssTarget: ['chrome120', 'safari17.4', 'firefox125'],
    cssMinify: 'lightningcss',
    modulePreload: { polyfill: false },
    reportCompressedSize: true,
  },
  plugins: [
    tanstackStart({ server: { build: { inlineCss: true } }, prerender: { enabled: true, crawlLinks: false }, pages: [{ path: '/' }] }),
    viteReact({ babel: { plugins: ['babel-plugin-react-compiler'] } }),
  ],
})
