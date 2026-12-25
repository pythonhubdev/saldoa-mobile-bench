# Saldoa bench: NitroUI

SPEC2.md in NitroUI. Source in `src/`, native projects in `android/` and `ios/`.

## Weekend update (26 December 2026)

- NitroUI **0.7.0 → 0.8.0** (nitro-ui-core, -renderer, -navigation, -glass, nitro-links, nitro-ui-cli; 24 Dec).
  React stays **19.3.0**: `bun update --latest` moved it to 19.3.1, but nitro-ui-renderer, -navigation, -glass and
  -harness 0.8.0 still depend on exactly `react@19.3.0`, so 19.3.1 would again give two copies of React (the blank
  screen of 22 Dec). Pinned back; the lock has one React. Type check (tsrs): clean. Icon font fixed.

## v3 (20 December 2026)

Versions: nitro-ui-core / -renderer / -runtime / -layout / -navigation / -glass / -cli and nitro-links 0.7.0
(released 2026-12-20), nitro-core 1.0.0-alpha.nightly.137.gd4793c40b8b8, React 19.3.0 (pinned by
nitro-ui-renderer 0.7.0), react-reconciler 0.34.0. Native project revision 2 on both platforms (`nitro-ui upgrade`: current).

Build (Android release, arm64-v8a only, R8 + resource shrinking):

    bun install
    bun run typecheck
    ANDROID_HOME=$HOME/Library/Android/sdk bun run android --build-only --release
    cp android/app/build/outputs/apk/release/app-release.apk ../../results/builds/v3/nitroui.apk

`android/gradle.properties` sets `nitroUIAbis=arm64-v8a`: the runtime module otherwise builds and packs x86_64 too.

Performance docs (the SDK's `nitro-ui-performance` skill and docs/components/list.md):
- One-line Text with `numberOfLines={1}` and `iosRenderer="core-text"`: already applied to every non-wrapping label (iOS only).
- Keep list rows cheap: rows are pre-formatted in `data.ts`, the renderers do no formatting; fixed item heights per type
  (`height` on each item: summary 62, header 52, row 65, last row 66, footer 32); `isContentEqualByType` per type.
- Remote image sizing, hardware bitmaps, MaskedView, shadow masks: not applicable (no remote photos, masks or row shadows).

Bench build rule: the Activity `List` has a `#FF00FF` background; every item (summary, headers, rows, a 32 tall footer
item that replaces `contentPadding.bottom`) paints its full width in bg, and the card inside a row paints its own colours.

Still unlike SPEC2 (NitroUI 0.7.0 still has no API for them): no letter spacing; the Insights pager does not snap;
the search field uses the system font (TextInput has no font props); the Welcome entrance uses EaseOut, not
cubic-bezier(.3,.7,.3,1). The sparkline is `assets/sparkline.png` (no vector drawing).
