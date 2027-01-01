# Saldoa benchmark app: TanStack Start (React, web)

SPEC2.md (Welcome, Home, Activity with 10,000 rows) in TanStack Start, ported from the One app, which is already
React with HTML and CSS. Same components, tokens, data module and markers; only the One-specific pieces changed:

- `UI.Scroll` (Home) became a plain `overflow-y: auto` div.
- The Insights pager (`UI.Scroll axis="x"` with snap offsets) became an `overflow-x: auto` div with CSS scroll snap
  (`x mandatory`, each card `scroll-snap-align: start`); the page dot follows `scrollLeft / 308`.
- `UI.VirtualList` became TanStack Virtual (`useVirtualizer`), with each item's exact height (`itemHeight`, SPEC2's
  fixed heights) as its size, overscan 4, and the 32 bottom padding as a bg footer.
- One's compiled `style()` classes became plain CSS classes in `src/app/app.css`.
- React Compiler on (`babel-plugin-react-compiler`), as in the One app.
- Bench sentinel kept: the list scroller is `#FF00FF`; every item paints its full width. 0 sentinel pixels at rest
  (checked on All, Money in, a search, and after scrolling 3,000 px).

Rendering: the page is prerendered at build time (`prerender` in `vite.config.ts`), like One's `ssg` mode, then
hydrated, so Welcome paints from HTML before any script runs; `welcome_ready` is logged after hydration.

Versions (21 Dec 2026): @tanstack/react-start 1.170.1, @tanstack/react-router 1.171.0, @tanstack/react-virtual 3.15.4,
React 19.3.1, Vite 8.4.4, @vitejs/plugin-react 6.3.1, babel-plugin-react-compiler 1.0.0.

Build: `npm install && npx vite build`. The static site is `dist/client/`. Client JS: 112 KB + 19.6 KB gzip.
