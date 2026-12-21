import { tanstackStart } from '@octanejs/tanstack-start/plugin/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  // Static output like the React port: the page is prerendered, then hydrated.
  plugins: [tanstackStart({ prerender: { enabled: true, crawlLinks: false }, pages: [{ path: '/' }] })],
})
