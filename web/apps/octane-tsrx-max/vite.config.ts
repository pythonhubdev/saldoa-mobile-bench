import { tanstackStart } from '@octanejs/tanstack-start/plugin/vite'
import { defineConfig } from 'vite'

// Max-optimised variant of ../tanstack-octane-tsrx (same app), with the same build settings as ../tanstack-max:
// Vite+ core (Rolldown), modern target, Lightning CSS, no modulepreload polyfill.
export default defineConfig({
  build: {
    target: ['es2024', 'chrome120', 'safari17.4', 'firefox125'],
    cssTarget: ['chrome120', 'safari17.4', 'firefox125'],
    cssMinify: 'lightningcss',
    modulePreload: { polyfill: false },
  },
  plugins: [tanstackStart({ server: { build: { inlineCss: true } }, prerender: { enabled: true, crawlLinks: false }, pages: [{ path: '/' }] })],
})
