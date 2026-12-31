# Saldoa benchmark app: Rune

SPEC2.md (Welcome, Home, Activity with 10,000 rows) in [Rune](https://github.com/anomalyco/rune), a
pre-release Rust UI framework with its own GPU renderer, text and layout. On Android a small Kotlin
host (`dev.rune.RuneActivity` / `RuneView`, a `SurfaceView` + `Choreographer`) drives Rune over an
`ANativeWindow`; everything on screen is drawn by Rune (wgpu: Vulkan, or GLES where Vulkan is missing), not by Android views.

- `src/lib.rs`: the three screens; `src/data.rs`: the SPEC2 data (same generator as apps/whisker).
- Fonts and the icon font are the shared `assets/fonts/*.ttf`, embedded with `include_bytes!` and
  handed to Rune through `AppSpec::fonts` (replacing Rune's built-in Inter). Icons are text in
  `SaldoaIcons` (code points from `assets/icons.json`).
- Sparkline: Rune's own vector drawing (`El::shape_with` + `Shape::fill_gradient` with a vertical
  linear gradient, then a 2-wide stroke). `assets/sparkline@3x.png` is not used.

## Rune 61abf8e (31 December 2026, before Android run 6)

Rune `dev` **fe9b5cf → 61abf8ebde4b0dd5e09f07f67cc17e115baeadc3** (31 December, head of `dev`; 1,043 commits), CLI built
from the same commit into this clone's `.toolchains/rune`.

## Weekend update (26 December 2026)

- Rune `dev` **f0dd562 → fe9b5cfd5409a32d66958d3ecad4645197ae2c75** (2026-12-23, head of `dev`; 322 commits). The
  rune CLI was reinstalled from the same rev (`cargo +1.99.1 install --git ... --rev fe9b5cf... rune-cli --locked`).
  `build-ios.sh` points at the new checkout. Rune has no release notes; from commit titles: incremental `place_inner`
  on rebuilds, precomputed root-scroll ownership in paint, scratch-buffer pooling (less allocation), faster text
  scanning, offscreen plain icons skipped in paint. Nothing changes how the app should be written.

## v3

Versions (2026-12-20):
- Rune `dev` at `f8c738f7dd25a6a6fcf74b48af6832b1dd543941` (2026-12-21 04:45 +1100, the head of `dev`;
  Rune has no releases, the README says to pin a `dev` rev). `Cargo.lock` started from Rune's own lock
  file at that rev.
- rune CLI (`rune-cli`) from the same rev:
  `cargo +1.99.1 install --git https://github.com/anomalyco/rune --rev f8c738f7dd25a6a6fcf74b48af6832b1dd543941 rune-cli --locked --force`
- Rust 1.99.1 (Rune's `rust-toolchain.toml`), target `aarch64-linux-android`; NDK 29.0.14206865;
  build-tools 37.0.0; platform android-36 (picked by the CLI); Kotlin compiler 2.5.0 in
  `../../.toolchains/kotlinc-2.5.0` (the CLI compiles Rune's Kotlin host with `kotlinc`).

Build (from this folder):

```sh
export ANDROID_HOME=$HOME/Library/Android/sdk
export ANDROID_NDK_HOME=$ANDROID_HOME/ndk/29.0.14206865
export KOTLIN_HOME=$PWD/../../.toolchains/kotlinc-2.5.0 PATH=$PWD/../../.toolchains/kotlinc-2.5.0/bin:$PATH
rune android build --release --abi arm64-v8a
cp target/android/saldoa-rune/saldoa-rune-arm64-v8a.apk ../../results/builds/v3/rune.apk
```

`Cargo.toml` sets `[package.metadata.rune.android] minify = true` (R8 over the Kotlin host with
Rune's shipped keep rules) and a release profile with `opt-level = 3`, fat LTO and one codegen unit.
Native libraries stay uncompressed and 16 KiB aligned (Rune's default; `--compress-native-libs` was
not used, so the `.so` is mapped from the APK). The APK is signed with the CLI's deterministic debug
key. No `tooling`/`hot` features, so the inspector socket is compiled out of the release build.

Markers: `App::on_frame_drawn`, which Rune's Android host calls after each drawn frame has been
encoded, submitted and handed to present (the hook runs with the runtime as that frame showed it).
It logs each marker once, the first time a drawn frame's state shows that screen, through
`__android_log_write` (tag `SaldoaBench`). `Tx::after_presented` exists but its delivery is not wired
in the Android page host at this rev, so it is not used.

Sentinel (BENCH BUILD RULE): the Activity scroll viewport is filled `#FF00FF`; every list item (summary,
headers, rows, footer) is a full-width element filled with the page bg `#F1EFE7`, holding the card
(surface or reviewFill, drawn per row with its own borders and corners) inside the 16 insets. The
32 bottom padding is a `footer` item of its own.

Differences from SPEC2: the text field is a real Rune `text_input` (Rune's own `TextEdit` + Android
`InputConnection`), so typing filters. Rune lays out in dp from `DisplayMetrics.density`, so the tap
points match the other apps.

## v3 iOS

Same crate, same screens (`src/lib.rs` unchanged apart from the iOS marker path), same Rune rev
(`f8c738f7dd25a6a6fcf74b48af6832b1dd543941`) and release profile (opt-level 3, fat LTO, 1 codegen unit).
Rune's standalone UIKit shell (IOS.md: `rune::run` / `App::run` -> `RuneIosAppDelegate` / `RuneIosSceneDelegate`,
a `CAMetalLayer` `RuneView` paced by `CADisplayLink` at up to 120 Hz), bundled with Rune's `scripts/ios-app`.

- Rust 1.99.1 with targets `aarch64-apple-ios` and `aarch64-apple-ios-sim` (added to `rust-toolchain.toml`);
  Xcode 27.3 (27C47), iOS SDK 27.3; deployment target iOS 15.0 (Rune's default).
- Entry point: `src/main.rs`, a `saldoa-rune` bin whose `main` calls `saldoa_rune::start()` on iOS (an empty `main`
  elsewhere; Android still loads the `cdylib` through `rune::android_main!`).
- `ios/Info.plist`: the plist `scripts/ios-app` generates (`CADisableMinimumFrameDurationOnPhone = true`,
  `UIApplicationSceneManifest` -> `RuneIosSceneDelegate`, indirect input events), narrowed to portrait-only,
  iPhone-only, light style; passed with `--info-plist`.

Build (from this folder):

```sh
./build-ios.sh          # unsigned device (arm64) release .app -> ../../results/builds/v3/ios/rune.app
./build-ios.sh --sim    # release simulator .app -> target/ios-out/sim/rune.app
# = CARGO_TARGET_DIR=$PWD/target ~/.cargo/git/checkouts/rune-c9b805e9ed8a3730/f8c738f/scripts/ios-app \
#     --manifest-path $PWD/Cargo.toml -p saldoa-rune --bin saldoa-rune --name rune --info-plist ios/Info.plist \
#     --target device --release --no-sign --out $PWD/target/ios-out/device
```

(`CARGO_TARGET_DIR` keeps the build out of the Rune checkout, which is `ios-app`'s default target dir.)

Markers on iOS: Rune's iOS shell does not call `App::on_frame_drawn` at this rev (only desktop, web and the
Android host do; `Tx::after_presented` is not delivered either), and its frame path reports only the `Acquire`
and `Runtime` stages to `App::on_frame_stage`. So on iOS (`mod ios_markers`, `cfg(target_os = "ios")`):
`AppSpec::poll` (which runs inside each frame's runtime step, after queued input and before commit/layout/paint)
notes the screen that frame commits; at the end of that frame's `Runtime` stage the marker is queued on the
main dispatch queue (`dispatch_async_f`). The whole frame (runtime step, drawable acquire, encode, submit,
`presentDrawable`) runs synchronously inside the `CADisplayLink` callback and the main queue is drained only
after it returns, so the line is written right after the frame that shows the screen was handed to present,
the same point as Android's `on_frame_drawn`. Lines are written with **`NSLog`** (CoreFoundation format string,
unified log / os_log of process `saldoa-rune`, plus stderr) in place of `__android_log_write`; read them with
`xcrun simctl spawn <udid> log stream --predicate 'eventMessage CONTAINS "SALDOABENCH"'` or the device syslog.
Each marker once.

Sentinel: unchanged (same code): the Activity viewport is `#FF00FF`; the simulator Activity screenshot has no
magenta pixels.

Differences from Android: Rune renders with Metal (wgpu) instead of Vulkan/GLES; the text field is Rune's
`RuneTextInput` (`UITextInput`) instead of an Android `InputConnection`. Layout is in pt, so the tap points match
the other iOS apps. The `.app` is unsigned (`--no-sign`) and not stripped; `tools/build/sign.sh` signs it.

