# Saldoa bench: One

SPEC2.md in One (HTML and CSS rendered natively). Source in `components/` and `routes/`.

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

## Run 9 (2 January 2027)

One 3.32.0. `web.inlineLayoutCSS: true`, and the Activity list keeps 16 rows mounted on each side with `pinnedIndices` and
`onScrollOffsetChange` (`useNearRows` in `components/App.tsx`), because the web `VirtualList` mounts no `overscan` rows
ahead of the scroll. See "Amendment for run 9" in `results/web/README.md`.
