import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    // Static output like the other apps (One builds with SSG): the page is prerendered, then hydrated.
    tanstackStart({ prerender: { enabled: true, crawlLinks: false }, pages: [{ path: '/' }] }),
    viteReact({ babel: { plugins: ['babel-plugin-react-compiler'] } }),
  ],
})
