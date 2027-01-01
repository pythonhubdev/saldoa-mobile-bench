import { octane } from '@octanejs/vite-plugin'
import { defineConfig } from 'vite'

// Octane's own app layer (octane.config.ts) instead of TanStack Start; build settings as in ../octane-tsrx-max.
// One CSS file: with CSS split per chunk, the loader fetches the sheet again although the page already has it inline.
export default defineConfig({
  build: { target: ['es2024', 'chrome120', 'safari17.4', 'firefox125'], cssMinify: 'lightningcss', cssCodeSplit: false, modulePreload: { polyfill: false } },
  plugins: [octane()],
})
