# Saldoa benchmark app: Octane on its own app layer (web)

The app code of the earlier Octane port (`src/app`, unchanged) without TanStack Start: Octane's own app layer
(`octane.config.ts`, one server-rendered route) from `@octanejs/vite-plugin`.

- `prerender.mjs` starts the built server, saves its page for `/` as a static file, puts the CSS inside the page and preloads
  the page's three scripts.
- `cssCodeSplit: false`: with CSS split per chunk, the loader fetched the stylesheet again although the page already had it.
- Octane 0.46.1, `@octanejs/vite-plugin` 0.10.2, `@octanejs/tanstack-virtual` 0.1.95, Vite+ core 8.4.5000.

Build: `bun install --frozen-lockfile && ./build.sh` (writes `web/builds/octane-app-max`).

Not the same feature set as TanStack Start: no typed router and no TanStack server functions.
