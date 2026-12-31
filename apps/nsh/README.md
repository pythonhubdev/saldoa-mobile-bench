# Saldoa benchmark app: NSH (TypeScript)

SPEC2.md in NSH (longbridge/nsh), written in TSX (`App.tsx`, `data.ts`).

## NSH 0.12.0 (31 December 2026, before Android run 6)

NSH **0.11.1 → 0.12.0** (7b4d3a7), CLI in this clone's `.toolchains/nsh-0.12.0`. It has a long list of behaviour
changes (github.com/longbridge/nsh releases, v0.12.0). Those that could touch this app: percentages and `aspectRatio` in
content-sized boxes, exact `lineHeight` on iOS for fonts with a line gap, the default spring ending at 701 ms instead of
531 ms, and the borders of a `List` taking room. No app code changed.

## Run 5 update (26 December 2026, evening)

- NSH **0.11.0 → 0.11.1** (9b9260c), CLI in `~/.nsh-0.11.1` (0.11.0 kept); the build scripts use 0.11.1. Release
  notes (github.com/longbridge/nsh releases, v0.11.1): fixes and performance only, no API change; crash fixes (SVG,
  Markdown, lists whose data just changed), faster Android flings under a backdrop blur, faster macOS list switches.
  No new guidance for this app.

## Weekend update (26 December 2026)

- NSH **0.10.1 → 0.11.0** (02c8f4f), CLI in `~/.nsh-0.11.0` (0.10.1 kept in `~/.nsh-0.10.1`); the build scripts use
  0.11.0. Release notes (github.com/longbridge/nsh releases): Android baseline profile for launches after install;
  less UI-thread work when an Android page opens; recycled list rows placed in about half the time; scroll-to-update
  delay down from 13-18 ms to 0.5 ms; lower memory for image-heavy Android screens; Taffy 0.17 (first-frame layout
  about 1% slower). Breaking changes are desktop-only (NavPage, file dialogs) and do not touch this app.
- No new guidance in the performance or list docs that this app does not already follow. Icon font fixed.

## v3

- NSH **0.10.1** (b799cb0, release of 2026-12-18), CLI and Android runtime installed side by side in `~/.nsh-0.10.1`
  (the v2 CLI 0.9.0 in `~/.nsh` is untouched).
- Build (release, arm64-v8a; `nsh package` builds the trimmed release runner `libnsh.so` itself):

      cd apps/nsh
      ANDROID_HOME=$HOME/Library/Android/sdk ~/.nsh-0.10.1/bin/nsh package . --target android --abi arm64-v8a
      cp ".nsh/out/Saldoa NSH.apk" ../../results/builds/v3/nsh.apk

  Signed with the debug key; application id `in.saldoa.bench.nsh`. No Java/Kotlin code of the app's own (NSH ships its
  host; the APK has one small `classes.dex`), so there is no R8 step to keep.
- Performance docs applied (nsh.dev/docs/performance, nsh.dev/docs/lists):
  - Activity uses `List` (virtualized, recycling cells) with `estimatedItemSize={65}` close to the real rows and
    `keyExtractor`; rows read `item()` where used.
  - A recycled cell's branch is made again only when the item's kind changes (`computed` of the kind), as
    "Branch on the kind of a row inside the row" recommends; v2 used three `<If>`s.
  - Fine-grained updates: Hide amounts writes one signal read only by the amount texts.
  - Not applied: `scrollValue` instead of `onScroll` for the Insights page dots. The dots are a discrete page index
    (SPEC2: "the dot follows the page"); the handler writes only when the page changes.
  - Not applicable: animated values (the Welcome rise-in is a style transition, run natively), Rust components (this
    app is the TSX variant; apps/nsh-rust is the Rust one).
- Bench sentinel: the `List` background is `#FF00FF`; every item is wrapped in a full-width bg (`#F1EFE7`) View
  (16 insets around the summary and cards, header rows); the 32 bottom padding is a bg `footer` instead of content
  padding.
