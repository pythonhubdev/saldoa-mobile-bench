# Saldoa benchmark app: TanStack Start with Solid 2, max (web)

SPEC2.md (Welcome, Home, Activity with 10,000 rows) in TanStack Start on Solid 2.0, written for Solid rather than translated
from `../tanstack-max`. Same data module, fonts, markers and build settings (Vite+ core, modern target, Lightning CSS, CSS inside
the prerendered page).

Solid 2.0.6 and TanStack Virtual 3.22.5 are stable releases. TanStack Start and Router for Solid 2 are release candidates
(2.0.0-rc.12); their stable 1.x line only takes Solid 1.

What makes it the max build, and what each step was worth (scratch timings, 2 January 2027, on battery, same conditions within a test):

- **Static markup.** Every style is a class or a literal string, so Solid compiles it into HTML templates. A state change
  switches one class or one text. Not timed on its own.
- **Activity is its own file**, fetched as soon as Welcome works: first visit 1,287 to 1,179 ms (5 rounds). None of the other
  TanStack or Octane builds split their code this way, so about 110 ms of this build's lead is the split, not Solid.
- **Ten spare list rows on each side** instead of four: blank fling frames 19 to 4 (median of 3), about 3 MB more. 16 was no better.
- **List rows are reused** (`src/app/list.ts`): script time per scrolled frame 0.32 to 0.19 ms, but the total is the same
  (1.3 ms; React 2.1 ms).
- Tried and left out: generating the 10,000 rows on first use (no gain), one script file (Rolldown keeps the route separate).
  Not tried: loading scripts ahead of fonts, which would improve the number while text stays blank for longer.

`@tanstack/solid-virtual` only supports Solid 1, so the list drives its framework-free core, `@tanstack/virtual-core`.

Checked against `../tanstack-max`: same pixels on every screen (Home differs in 35 of 3 million), and the same visible rows in
160 random jumps, filters and searches.

Build: `bun install --frozen-lockfile && bun run build`, then copy `dist/client/` (without `.vite`) to `web/builds/tanstack-solid-max/`.
