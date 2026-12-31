# Saldoa bench: React Native + Loom

## Loom f335db2 (31 December 2026, before Android run 6)

Loom `main` **9dd40472485a → f335db27e941** (4 commits; still 0.89.0-rc.4), packed as
`vendor/react-native-loom-f335db27.tgz`. `loom materialize`, `loom setup` (every step already applied) and `loom doctor`:
0 problems, 0 warnings. No app code changed.

## Run 5 update (26 December 2026, evening)

- Loom `main` **0d81600433c6 → 9dd40472485a** (26 Dec; still 0.89.0-rc.4), packed with `bun pm pack` as
  `vendor/react-native-loom-9dd40472.tgz`; `bunx loom materialize`, `bunx loom setup` (no change), `bunx loom doctor`:
  0 problems. 8 commits, from their titles: Android launches start rendering without waiting for the view managers of
  views not yet used; the layout thread stays attached to the Java VM; the baseline profile covers the libraries a
  launch runs; the process's file table grows off the render thread at startup; Reanimated shared-value adapters; a
  bench variant. No new guidance for this app.

## Weekend update (26 December 2026)

- Loom `main` **417e09f5 → 0d81600433c6** (2026-12-25; still package version 0.89.0-rc.4, which is not on npm),
  packed with `bun pm pack` as `vendor/react-native-loom-0d816004.tgz`; `bunx loom materialize` and `bunx loom setup`
  (it only re-indented one Info.plist line); `bunx loom doctor`: 0 problems. 452 commits, mostly fixes: list
  scrolling and scroll events, renderer commit and layout races, iOS texts far off screen released with their view,
  Android images decoded again when their view grows, Yoga memory layout. No new guidance for this app.
- React Native stays 0.89.1 (the latest stable); `bun update --latest` changed only transitive packages.
- Android build break: Android lint (`lintVitalAnalyzeRelease`, a release-build check that adds nothing to the APK)
  crashed inside lint itself on Loom's new `BatchedAnimatedPropsMountItem.kt`. `tools/build/android_v3.sh` now skips
  lint vital for Loom only (`-x lintVitalRelease -x lintVitalAnalyzeRelease -x lintVitalReportRelease`).
- iPhone: the fonts are now in the Xcode project (`ios/SaldoaBench/Fonts/`, `UIAppFonts`) instead of being copied
  into the built app. Icon font fixed (`docs/icons-26dec.md`).

## v3

- Loom `main` at 417e09f57a9e416b2649d5d481807a3bee6b0033 (2026-12-19; package version 0.89.0-rc.4), packed with
  `npm pack` in `packages/react-native-loom` as `vendor/react-native-loom-417e09f5.tgz`. React Native 0.89.1 (the
  version Loom's `overrides.json` supports), React 19.3.1, React Compiler 1.0.0, react-native-safe-area-context 5.11.1,
  @legendapp/list 3.10.0, babel-plugin-transform-remove-console 6.9.4. Application id `in.saldoa.bench.loom`, arm64-v8a.
- Loom settings: `loom.renderer=true`, `loom.js=background` (the default mode), Loom JS renderer (the default;
  manifest `loom.jsRenderer`), folding on through `react-native-loom/babel` (on by default). No feature packages:
  no LoomList, no paint, no transitions, no `@react-native-loom/startup` (first-screen snapshots off; `loom.snapshot`
  defaults to false). Loom's native code is built from source: 0.89.0-rc.4 has no prebuilt on Maven Central
  (`loom.settings.gradle` checks and falls back).
- Build: `bun install --frozen-lockfile && cd android && ANDROID_HOME=$HOME/Library/Android/sdk ./gradlew assembleRelease` (the source build
  of Loom's ReactAndroid needs `ANDROID_HOME`; first build about 15 min) then
  `cp android/app/build/outputs/apk/release/app-release.apk ../../results/builds/v3/loom.apk`.
  Release: R8 + `shrinkResources`, no dev menu, Hermes bytecode. `bunx loom doctor`: versions and toolchain match.
- The JavaScript (`src/`) is identical to apps/reactnative; only the entry plumbing differs (`withLoom` in
  metro.config.js, `react-native-loom/babel` in babel.config.js, `reactNativePath` in react-native.config.js).
  `bunx loom setup` also added the iOS SPM dependency hook to react-native.config.js; its `pod install` was not run.

### Performance docs applied

- Loom `website/docs/start/keeping-js-fast.md`: rows memoised (`CardRow` is `memo`, React Compiler on) and
  `renderItem` does no work (items are prepared in `buildItems`); fixed sizes (`getFixedItemSize`); stable keys;
  animations off the JS thread (`useNativeDriver`); release build. Not applied: "render lists further ahead" for
  background mode (`drawDistance` kept at Legend List's default by decision, same as React Native);
  `startTransition`/`useDeferredValue` (a chip or search rebuild is one pass over 10,000 prepared rows and a
  one-screen commit, not a large update); workers and chunked loops (no heavy JS); `setNativeProps`/Reanimated for
  press feedback (the app has no press highlights).
- `website/docs/start/modes.md`: background mode, the default.
- `website/docs/rendering/setup.md`, `folding.md`, `docs/start/capabilities.md`: Loom JS renderer and folding on.
  Loom state, LoomList, paint and style transitions are not used, so the JavaScript stays the same as React Native's.
- `website/docs/startup/`: first-screen snapshots stay off (experimental).
- React Native's own pages, as in apps/reactnative/README.md: console calls stripped in release except the
  `console.info` markers, inline requires, Hermes, `SafeAreaProvider initialMetrics`.

### Activity list: Legend List 3.10.0 (`@legendapp/list/react-native`)

Props set (legendapp.com/open-source/list/v3/performance, /guides, /api):
`keyExtractor` (stable keys `summary`, `review`, `g<group>`, `r<id>`, `t<id>`), `getItemType` (`summary`, `header`,
`row`, `rowLast`: one recycling pool per fixed height), `getFixedItemSize` (62 / 52 / 65 / 66 by type, so nothing is
measured), `recycleItems`, `estimatedItemSize={65}` (rows are far from the 100 default), `estimatedListSize` (window
less the fixed header and tab bar) with `showImmediately` (rows mount in the list's first commit, so the
`activity_ready` marker follows a commit that holds rows), `dataKey` = filter + query (a chip or search change is a new
data set; the list also scrolls to 0), `ListFooterComponent` (the 32 bottom padding as an opaque item),
`keyboardShouldPersistTaps`. Not set: `extraData` (avoided, as the page says), `drawDistance` (default 250, by decision),
`experimental_adaptiveRender` (off), `useRecyclingState`/`useRecyclingEffect` (rows have no local state to reset),
`maintainVisibleContentPosition` (default; nothing is inserted above the viewport).

Bench sentinel: the list's own `style` paints `#FF00FF`. Every item is full width and opaque: the summary and each card
row sit in a full-width `#F1EFE7` wrapper with 16 side padding (covering the insets and the outside of the rounded
corners), day headers paint `#F1EFE7`, and the 32 bottom padding is a `#F1EFE7` footer item. The list's top edge is put
on a whole device pixel (the 16 gap above it shrinks by under one pixel): with a fractional origin, Yoga's rounding
left 1 px seams between the absolutely positioned rows (seen at density 2.2). When a filter or search leaves fewer rows
than fill the screen, the empty area below the footer is magenta (no items there).

### Sparkline

As React Native: `assets/sparkline@3x.png` (SPEC2, Assets), now stretched to the panel width (a v2 bug drew it at the
asset's own 358 dp). Loom's `paint` could draw it as a vector, but that would make the JavaScript differ from React
Native's.

### Other fixes since v2

- The active tab pill: on Android, React Native 0.89 drew it square when its background was added on selection. The idle
  pill now paints the tab bar's own colour (`surface`), so selecting only changes a colour and the pill stays round.
