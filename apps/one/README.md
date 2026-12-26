# Saldoa bench: One

SPEC2.md in One (HTML and CSS rendered natively). Source in `components/` and `routes/`.

## One 3.25.1 (25 December 2026)

Build with One CLI v3.25.1 (`one upgrade --to 3.25.1`). The commands below are unchanged.

What changed in the app, with the same screens and the same list for every filter and search:
- A filter tap still rebuilds the whole list. Each transaction stores which filters it passes, item keys are whole
  numbers, and a day's name and total become text when its header is shown, so a rebuild makes no strings.
- `VirtualList` sets `itemType` by row kind (day header vs transaction row), card border radii and gain text use
  precomputed styles, day header labels use compiled `style()` classes, and the list style and footer are hoisted.
- An Activity row is one box with its own border instead of a card around a row, and its initials are one text element.
- The page dots on Home read the scroll position through `one/values`, so a swipe between the cards renders nothing in
  React.

Runtime changes in One 3.25.1 since the v3 run 3 build (3.19.0) include batched Android events and layout, frame-aligned
fling stepping, deferred list row teardown, full-window `VirtualList` filter anchoring with offscreen row recycling,
iOS cached border images and dynamic selector refcounting, and Windows x64 Android builds.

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
