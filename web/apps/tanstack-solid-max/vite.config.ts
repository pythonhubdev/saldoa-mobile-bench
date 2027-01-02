import { tanstackStart } from '@tanstack/solid-start/plugin/vite'
import viteSolid from '@solidjs/vite-plugin'
import { defineConfig } from 'vite'

// The same build settings as ../tanstack-max: Vite+ core (Rolldown), modern target, Lightning CSS, CSS inside the
// prerendered page. Solid's own compiler takes the place of React Compiler.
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
    viteSolid({ ssr: true }),
  ],
})
