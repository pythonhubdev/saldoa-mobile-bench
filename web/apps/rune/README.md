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
