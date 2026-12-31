# Saldoa bench: One

SPEC2.md in One (HTML and CSS rendered natively). Source in `components/` and `routes/`.

## One 3.30.2 (31 December 2026, before Android run 6)

3.26.1 → 3.30.2 (github.com/onejs/one/releases). `one check`: see the build log. Notes that touch this app: from 3.28.0
pages start light until their CSS asks for dark, and `VirtualList` changed how it anchors its scroll position; from 3.29.0
virtual lists run insert and remove `animate` effects natively. No app code changed.

## Activity list and Home dots tuned by the One team (natew, PR #2; merged 26 December 2026, before Android run 5)

Nate (One team) opened https://github.com/pythonhubdev/saldoa-mobile-bench/pull/2 with three commits. All of it is
merged, with his authorship kept. In his words, the app keeps the same screens and the same list for every filter and
search; what changed:

- **Item keys are whole numbers** (a row's key is its transaction number, a day group's follows the rows, the first
  four items' follow the groups). One keeps a list on its fast path only while every key is a whole number from 0 to
  65,535 (his comment in `data.ts`).
- **`VirtualList` `itemType` by row kind** (day header vs transaction row). This replaces our own split from the
  weekend update (`row` / `rowLast` / ...): where the PR and our update overlapped, the PR was taken.
- **Precomputed styles:** card border radii (`cardStyles`, one per first/last/review combination), gain text
  (`amountGain`), compiled `style()` classes for day header labels, and a hoisted list style and footer.
- **A flatter Activity row:** one box with its own border instead of a card around a row, and the initials are one text
  element instead of a box holding a text.
- **Home page dots** read the scroll position through `one/values` (`Values.value`, `useDerive`, `motion`), so a swipe
  between the insight cards renders nothing in React.
- `TxRow` lost its `hide` prop: it is only used for Home's Recent rows now, which always go through `Amount` (the eye
  toggle still hides them).
- **Data shortcuts that the other 10 apps do not use:** each transaction stores a bitmask of the filters it passes
  (`filters`), so a filter tap tests one bit instead of comparing fields, and a day header keeps its group number and
  total as numbers, turned into text (`dayLabel`, `signed`) only when the header is drawn, so rebuilding the list makes
  no strings. The other apps build their list items with the filter check and header text as specified in SPEC2.md.

Kept from our side, on top of the PR: One 3.26.1 (the PR was written on 3.25.1) and the seam fix (the 1 px hard
shadow below day headers and the summary, so the list shows 0 sentinel pixels at rest). The merge conflicts were only
in this README and in `App.tsx` where the PR and our seam fix / `itemType` touched the same lines.

## Weekend update (26 December 2026)

- One **3.19.0 → 3.24.0** (`one upgrade --to 3.24.0`; `one upgrade --check` still named 3.23.0 as latest). The
  3.19.0 binary is kept as `.toolchains/one/bin/one-3.19.0`. `one check`: 0 errors, 0 warnings.
- Changes since 3.19.0 that touch what we measure (GitHub releases; the onestack.dev changelog pages return 404):
  3.19.1 iOS production bundles drop the dev menu overlay; 3.20.2 and 3.20.4 VirtualList speedups; 3.21.0 opt-in
  VirtualList row recycling by `itemType`, a request for 120 Hz while content moves, reconciler and mount speedups;
  3.22.0 a stale-rows fix and appends that mount only the new rows; 3.23.0 Android scrolling lists on native views
  by default, startup code and fonts packed and mapped, frame submission off the main thread; 3.24.0 iOS lists keep
  drawn rows, Android layout-only boxes flatten, flings step before the frame that shows them.
- New guidance applied (`ui-virtual-list.md`, `itemType`): rows are recycled by type, the same split as the RN
  apps' Legend List `getItemType` (`row`, `rowLast`, `header`, ...). Rows hold no local state, so nothing resets.
- Icon font fixed (`docs/icons-26dec.md`): rebuilt.

## v3 (20 December 2026)

Versions: One CLI v3.15.1 (`one upgrade`; the binary carries the framework), React Compiler on (`react.compiler: true`).
v2 used 3.10.0, kept as `.toolchains/one/bin/one-3.10.0`.

Build (Android release, arm64-v8a):

    ../../.toolchains/one/bin/one check
    ANDROID_HOME=$HOME/Library/Android/sdk ../../.toolchains/one/bin/one build --target android
    cp .one/native/android/app.apk ../../results/builds/v3/one.apk

Performance docs (`.one/docs/guides-css.md`, `guides-background-and-profiling.md`, `ui-virtual-list.md`):
- Compiled `style()` atomic classes: used for every container in the Activity list rows and TxRow.
- `'use background'` / `startTransition` for filtering: not used. Filtering 10,000 rows takes a few ms, and splitting
  the chip/search commit would let the first frame after a tap show only the chip, which the tap metric would count
  as the answer.
- Render highlights and `One.Profiler`: diagnostics, iOS only.
- VirtualList has no fixed-height API; `estimatedRowHeight={65}` (the common row height), default overscan.

Bench build rule: the VirtualList's style has `backgroundColor: #FF00FF`; each item paints its full width in bg
(cards inset 16 inside that), the footer is a 32 tall bg block. One lays rows out at fractional pixels
(52 dp = 114.4 px at density 2.2) and anti-aliases each row's clip edge, so a 1 px blended seam (about
rgb(245,182,237), not #FF00FF) shows at some row boundaries. Rows clip their content, so it cannot be covered.

### Resting seam fix (26 December 2026)

On Android, One's VirtualList left a 1 px line of list background (the magenta sentinel) below the section headers
(52 dp) and the summary (62 dp), which are not whole pixels at 2.2 px/dp. It was visible at rest on the iQOO and in the
Mi run-3 videos, with One 3.19 through 3.25.1, with and without `itemType`. Both items now carry a hard 1 px shadow in
their own background colour (`boxShadow: 0 1px 0 0 <bg>`), which paints that pixel; the next item draws over it
wherever there is no seam. Checked: 0 sentinel pixels at rest on Activity at four scroll positions.

### One 3.26.1 (26 December 2026, before Android run 5)

3.25.1 -> 3.26.1 (https://github.com/onejs/one/releases, v3.26.0 and v3.26.1). Relevant on Android: offscreen native
views beyond the active viewport are culled (#1621); unchanged layout-only boxes are skipped when mounting (#1651);
mount child lists reused per publish pass; scroll steps counted in a frame's own turn so overscroll edges ask for no
extra frames (#1649, #1650); SVG decoding off the UI thread (#1570); border-only style changes no longer reallocate
drawables (#1484). `native.androidModules` was replaced by import-scoped dependencies; this app uses neither. No new
guidance that applies to this app; no app change. `one check`: 0 errors, 0 warnings.

### One 3.25.1 (26 December 2026, before Android run 4)

3.24.0 -> 3.25.1 (https://github.com/onejs/one/releases). Relevant: VirtualList data/filter changes mount a full
visible window around the new anchor and drop far-offscreen rows so recycling reuses slots on the first frame;
Android events batched through the shared JavaScriptCore dispatcher; headless Android startup skips an unused colour
table; refcounted id/class/selector atoms (memory). No app change needed.
