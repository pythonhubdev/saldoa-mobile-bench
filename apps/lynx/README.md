# Saldoa benchmark app: Lynx (ReactLynx)

SPEC2.md in [Lynx](https://lynxjs.org) with ReactLynx, inside a minimal native Android host
(`android/`, Kotlin, one `LynxView`), built the way https://lynxjs.org/guide/start/integrate-with-existing-apps
describes (not Lynx Explorer). Application id `in.saldoa.bench.lynx`.

## v3

Versions (latest stable on 2026-12-20):

| Piece | Version |
| - | - |
| Lynx Android SDK (`org.lynxsdk.lynx:lynx`, `lynx-jssdk`, `lynx-trace`, `primjs`, `lynx-service-log`) | 4.3.0 |
| XElement `xelement-svg` + `servalsvg` (sparkline), `xelement-input` (search field) | 4.3.0, servalsvg 0.0.2 |
| `@lynx-js/react` (ReactLynx) | 0.130.1 |
| `@lynx-js/rspeedy` | 0.19.5 (Rsbuild 2.3.3, Rspack 2.3.7) |
| `@lynx-js/react-rsbuild-plugin` | 0.22.9 |
| `@lynx-js/types` | 4.5.0 |
| Android Gradle Plugin / Gradle / Kotlin | 8.13.2 / 8.14 / 2.2.20 (JDK 21), compile/target SDK 36, min 24 |

Build (from the repo root):

```sh
apps/lynx/build.sh
# = (cd apps/lynx/js && npm ci && npx rspeedy build)
#   cp js/dist/main.lynx.bundle and assets/fonts/*.ttf into android/app/src/main/assets
#   (cd apps/lynx/android && ./gradlew :app:assembleRelease)     # R8 + resource shrinking, arm64-v8a only
#   cp .../app-release.apk results/builds/v3/lynx.apk
```

`package.json` overrides `css-what` to 8.1.0 (a build-time dependency of the CSS minifier; 7.0.0 has open advisories
and the machine's npm firewall refuses it). Nothing of it reaches the app.

### How it is built

- **IFR** (https://lynxjs.org/guide/interaction/ifr): the bundle is read from the APK synchronously in
  `MainActivity.onCreate` and passed as bytes (`LynxLoadMeta.setBinaryData`); all data is generated in the bundle, so
  Welcome is rendered on the main thread inside `loadTemplate`, before the first frame (default thread strategy,
  `firstScreenSyncTiming: 'immediately'`). Safe-area insets and the window size go in as `globalProps`, read
  synchronously from `WindowManager.currentWindowMetrics`.
- **Fonts**: the SPEC2 fonts and `SaldoaIcons.ttf` are in `assets/fonts` and registered with Lynx's host-side
  `TypefaceCache` (a lazy provider, `BenchApp.registerFonts`): each static instance is its own `font-family` name
  (Lynx's docs advise against `font-weight` with custom families). Faces resolve synchronously during layout, so the
  first frame already has the real fonts; no `@font-face` fetch.
- **Sparkline**: Lynx's own `<svg>` element (XElement + servalsvg): path, 2 px gain stroke with round joins, vertical
  gradient fill 16 % -> 0, drawn at its real width (no stretching).
- **Markers**: each screen's root has `__lynx_timing_flag="welcome_ready" | "home_ready" | "activity_ready"`
  (https://lynxjs.org/guide/performance/monitor-performance/timing-flag). Lynx emits a `PipelineEntry` once the flagged
  pipeline has been painted and hands it to `LynxViewClientV2.onPerformanceEvent`, which logs `SALDOABENCH <id>`.
  The entry's `paintEnd` equals the host's `drawEnd` (end of the View draw pass that shows the content); the log line
  follows it by 0.3-2 ms. A flag fires once, so each marker is logged exactly once.
- **Activity list**: `<list list-type="single">`, `item-key` (= `key`) on every item, `reuse-identifier` per kind
  (`summary`, `header`, `row`, `review-row`, `footer`), `estimated-main-axis-size-px` = the real height (62 / 52 / 65 /
  66 / 32; Lynx px are dp, and Lynx itself multiplies this value by its px -> layout-unit scale, so no density factor
  is applied in JS), `preload-buffer-count` = one screen of rows (`ceil(screenHeight / 65)`). Items are written inline
  in each `<list-item>` (no component per item), so each kind compiles to one snapshot. Filter/search changes rebuild
  the items and call `scrollToPosition(0)`.
- **Insights pager**: a horizontal `<list>` with `item-snap` (Lynx's paginated scrolling); the dot follows `bindsnap`.
- **Hide amounts**: a context read only by the amounts and the eye button.

### Sentinel (BENCH BUILD RULE)

`.activity-list` (the `<list>` itself) has `background-color: #FF00FF`. Every item's outer view is full width with
`#F1EFE7` and its exact height: the summary item (62, the sunken box inset 16), headers (52), rows (65 / last 66,
padding 0 16 around the card slice, which paints surface or reviewFill and its own borders/corners), and a 32 px
footer item for the bottom padding. The 16 above the list is the filter row's own padding, outside the list (as in
the React Native app). Nothing else is magenta.

### Performance docs applied

| Page | Recommendation | Done |
| - | - | - |
| [IFR](https://lynxjs.org/guide/interaction/ifr) | bundle loaded synchronously, data ready at start | yes (bytes from assets, sync `loadTemplate`) |
| [`<list>`](https://lynxjs.org/api/elements/built-in/list) | `item-key`, `estimated-main-axis-size-px` close to real, `reuse-identifier` for structurally different items, `preload-buffer-count` = one screen | yes, all four |
| [Bundle size](https://lynxjs.org/guide/performance/analysis-performance/analysis-bundle-size) | `extractStr`, `optimizeBundleSize`, keep background-only code off the main thread | `extractStr: true`, `optimizeBundleSize: true`, `removeConsole`; the only effect is ReactLynx's own (`useEffect`) |
| [Render time](https://lynxjs.org/guide/performance/analysis-performance/analysis-render-process), [ReactLynx pipeline](https://lynxjs.org/guide/performance/analysis-performance/reactlynx-render-process) | cut framework diff work | list items inlined (no per-item components): first Activity render went from 2.6 s to 1.6 s on the Mi 11X Pro |
| [Fluency](https://lynxjs.org/guide/performance/analysis-performance/analysis-fluency) | shallow hierarchies, no off-screen buffers, no images on the critical path | no images at all; no filters/blur; flat rows |
| [Main Thread Script](https://lynxjs.org/react/main-thread-script) | MTS for gesture-following animation and scroll-linked updates | not used: no screen has a gesture-following animation. The eye toggle and the chips change React state across many nodes (MTS can only set element styles/attributes); the pager dot changes once per page via `bindsnap`, not per scroll frame |
| [Performance API](https://lynxjs.org/guide/performance/monitor-performance/performance-api), [Timing flag](https://lynxjs.org/guide/performance/monitor-performance/timing-flag) | mark key pipelines, read `PipelineEntry` | used for the markers |
| Memory / trace / devtool pages | analysis tools | not applicable to the build (no devtool in the APK) |
| React Compiler | experimental | off (not enabled) |

### Known differences from SPEC2

- R8: the Lynx docs' keep rules are not enough for 4.3.0 (its native code looks up a static `log` method by name and
  aborts at start). `proguard-rules.pro` keeps `com.lynx.**` names/members; everything else is shrunk.
- The search field is XElement's `<input>` (registered by hand in `MainActivity`, as the individual `xelement-input`
  package has no behaviour generator). Typing could not be checked on the phone (the gesture helper cannot type).
- First visit to Activity: ReactLynx diffs and ships all ~11,700 `<list-item>`s to the main thread (the list renders
  only what is on screen, but the item descriptions are all created): ~1.6 s from the tab tap to the
  `activity_ready` paint on the Mi 11X Pro (diff 0.64 s, pack 0.34 s, parse 0.13 s, patch 0.25 s). Chip taps pay the
  same kind of cost for the new item set.
