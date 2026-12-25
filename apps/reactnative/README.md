# Saldoa bench: React Native

## Weekend update (26 December 2026)

- React Native stays **0.89.1** (latest stable, 15 Dec); Legend List stays **3.10.0** (latest; 4.0.0 is still
  `next`). `bun update --latest --recursive` changed only transitive packages. Type check (tsrs): clean.
- iPhone: the fonts are now in the Xcode project (`ios/SaldoaBench/Fonts/`, `UIAppFonts`) instead of being copied
  into the built app. Icon font fixed (`docs/icons-26dec.md`).

## v3

- React Native 0.89.1 (New Architecture, Hermes; hermes-compiler 260318099.0.9), React 19.3.1, React Compiler
  (babel-plugin-react-compiler 1.0.0), react-native-safe-area-context 5.11.1, @legendapp/list 3.10.0,
  babel-plugin-transform-remove-console 6.9.4. Application id `in.saldoa.bench.reactnative`, arm64-v8a only.
- Build: `bun install --frozen-lockfile && cd android && ./gradlew assembleRelease` then
  `cp android/app/build/outputs/apk/release/app-release.apk ../../results/builds/v3/reactnative.apk`.
  Release: R8 (`minifyEnabled`) + `shrinkResources`, no dev menu, Hermes bytecode.
- The JavaScript (`src/`) is the same file for apps/loom; only the renderer differs.

### Performance docs applied

- reactnative.dev/docs/performance: release build only; `babel-plugin-transform-remove-console` in Babel's
  `production` env strips every `console.*` call (ours and the libraries') except `console.info`, which only the
  `SALDOABENCH` markers use (`useMark` in src/App.tsx) so they still reach logcat (`ReactNativeJS`); FlatList replaced
  by Legend List (the page names it); `Animated` with `useNativeDriver: true` for the Welcome entrance. Not applicable:
  `LayoutAnimation`, `renderToHardwareTextureAndroid`, `requestAnimationFrame` around heavy presses (no heavy press
  handlers), image size animation.
- reactnative.dev/docs/optimizing-javascript-loading: Hermes (on); inline requires (`inlineRequires: true`, stated in
  metro.config.js; it is the CLI default); no module side effects beyond the data tables. Not applied: `React.lazy` for
  screens (a Suspense fallback would add a commit before Activity's first content, and Hermes bytecode already loads
  lazily); RAM bundles (not supported with Hermes).
- SafeAreaProvider gets `initialMetrics={initialWindowMetrics}` so the first frame has the insets.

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

React Native has no vector drawing of its own, so the sparkline is `assets/sparkline@3x.png` (SPEC2, Assets), as in v2.
v3 fixes a v2 bug: the image took the asset's own 358 dp width instead of stretching 4 past the panel content on each
side; it now sits in a stretching wrapper with `width: '100%'`.

### Other fixes since v2

- The active tab pill: on Android, React Native 0.89 drew it square when its background was added on selection. The idle
  pill now paints the tab bar's own colour (`surface`), so selecting only changes a colour and the pill stays round.
