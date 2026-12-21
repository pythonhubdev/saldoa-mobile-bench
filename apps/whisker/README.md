# Saldoabench

A [Whisker](https://github.com/whiskerrs/whisker) app.

## Develop

```sh
# On an iOS Simulator (macOS only).
whisker run ios

# On an Android device or emulator.
whisker run android
```

Run `whisker doctor` first to verify your toolchain is set up for each
target.

## Edit

The UI lives in [`src/lib.rs`](src/lib.rs). Save any change and
`whisker run` hot-patches the running app in under a second, without a
restart. Only the components you edited are rebuilt, so state owned by
the rest of the tree is kept. Edits outside components (a helper
function, a type) or to `Root` rebuild the whole UI.

App-level metadata (bundle id, app name, Android / iOS deployment
settings) lives in [`whisker.rs`](whisker.rs). `whisker run` and
`whisker build` generate the native projects under `gen/` from it, so
there is nothing else to run. Edits there need a `whisker run` restart
since they reshape the generated project. Add plugin crates with
`cargo add`, then configure them in `whisker.rs`.

### Opening the native project in Xcode or Android Studio

To generate `gen/` without building or launching the app, for example to
open `gen/ios` in Xcode before the first `whisker run`:

```sh
cargo run --bin whisker-config --features whisker-config -- ios
```

Pass `android`, `desktop`, or `web` instead, or omit the platform to
generate all four.

## Build for release

Build the generated projects with Xcode or Gradle, or use `whisker build`:

```sh
# Android release APK
( cd gen/android && ./gradlew :app:assembleRelease )

# iOS Simulator .app (Release configuration)
xcodebuild -project gen/ios/<Scheme>.xcodeproj \
  -scheme <Scheme> -configuration Release \
  -destination 'generic/platform=iOS Simulator' build
```

The `gen/` tree is refreshed automatically on every `whisker run`;
delete it whenever you want a clean re-generate.

## v3 (Saldoa benchmark)

- Whisker **20261220.1** release: `whisker` / `whisker-cng` 0.19.7, whisker-input / -safe-area / -svg 0.14.11,
  Android runtime `rs.whisker:whisker-runtime-android:0.1.30`, Gradle plugin 0.5.1. CLI 0.19.7 installed with
  `cargo install whisker-cli --version 0.19.7 --locked --root ~/.whisker-0.19.7` (the 0.19.4 CLI in `~/.cargo/bin` is
  untouched; the generated Gradle project calls the CLI named by `WHISKER_CLI`).
- Build (Gradle release, Rust release profile with `lto = true`, `codegen-units = 1`, arm64-v8a only):

      cd apps/whisker
      rm -rf gen/android
      PATH=$HOME/.whisker-0.19.7/bin:$PATH WHISKER_CLI=$HOME/.whisker-0.19.7/bin/whisker \
        ANDROID_HOME=$HOME/Library/Android/sdk ./build.sh android
      cp gen/android/app/build/outputs/apk/release/app-release.apk ../../results/builds/v3/whisker.apk

- No performance page in Whisker's docs (whisker.rs/llms.txt lists none). Followed instead: whiskerrs/benchmarks
  (`apps/whisker/BUILD.md`, NOTES.md: Gradle release + `lto = true`, `codegen-units = 1`, same as here) and the List
  design doc (docs/list-design.md: `List` is the virtualized list; it has no size/reuse hints to set).
- R8 stays off: whisker-cng writes `isMinifyEnabled = false` for every build type and the runtime AARs ship no
  consumer keep rules, so turning it on would mean writing keep rules for Whisker's JNI/module classes by hand.
- Fonts: still Roboto on Android. 0.19.7 still resolves `font-family` with `Typeface.create(name)` (system fonts
  only); icons stay inline SVG (whisker-svg), not the icon font.
- Sparkline: whisker-svg 0.14.11 still has no gradients, so the area is a View with a CSS `linear-gradient`
  clipped by a CSS `clip-path` path through the same points; the line is an SVG drawn at the box's own width
  (whisker-svg always scales with `xMidYMid meet`).
- Keys: Whisker keeps an item's Owner while its key stays, so the keys now carry the day total and the card edges
  (in v2 a header could keep its old total after a filter change).
- Bench sentinel: the List background is `#FF00FF`, every item is a full-width bg View, the footer is bg. Whisker
  places items at fractional pixels (62, 52, 66 dp at density 2.2), so each item paints a 2 dp bg strip straddling
  its bottom edge as its first child, and a 1 dp bg strip covers the List's top edge; otherwise anti-aliased
  hairlines of magenta show between items at rest.
