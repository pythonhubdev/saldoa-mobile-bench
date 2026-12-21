# Saldoa benchmark app: TanStack Start on Octane (web)

The TanStack Start port (`../tanstack`) on Octane instead of React, through Octane's TanStack Start binding
(`@octanejs/tanstack-start`, `@octanejs/tanstack-router`) and its TanStack Virtual binding
(`@octanejs/tanstack-virtual`). Same `App.tsx`, `data.ts`, CSS and markers, with only these changes:

- Imports from `octane` instead of `react`, and `@octanejs/tanstack-virtual` instead of `@tanstack/react-virtual`.
- The search field uses `onInput`: Octane has no synthetic `onChange` (docs/differences-from-react.md).
- The root document uses the binding's `Html`, `Head` and `Body`, as in Octane's own TanStack Start benchmark app.
- No React Compiler: Octane's own compiler is always on (it ships with `octane`, parser peer `@tsrx/oxc`).

Written as `.tsx` (the React-compatible path, "change the imports"), not Octane's `.tsrx` template syntax.
Same prerendered-then-hydrated static output as the React port. 0 sentinel pixels at rest (All, Money in, a search,
after scrolling 3,000 px); screenshots match the React port.

Client JS after build: 190 KB gzip (React port: 130 KB).

Versions (21 Dec 2026): octane 0.42.0, @octanejs/tanstack-start 0.2.41, @octanejs/tanstack-router 0.3.28,
@octanejs/tanstack-virtual 0.1.91, @tsrx/oxc 0.24.0 (the version octane pins), Vite 8.4.4.

Build: `npm install && npx vite build`. The static site is `dist/client/`.
