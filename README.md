# Saldoa mobile framework benchmark

Two Saldoa screens built the same way in eight frameworks, measured on the Android Emulator and the iOS Simulator (10 December 2026).
**Emulator numbers are not phone numbers.** The shared app specification is [SPEC.md](SPEC.md).

## Versions

| Framework | Version | Android | iOS Simulator |
| --- | --- | --- | --- |
| Flutter | 3.50.2 (Dart 3.14.2) | release | debug only |
| DartNative | 1.12.0 (Dart 3.12.2) | release, needs a licence key | not built |
| NSH ("NativeShell", longbridge/nsh) | 0.9.0 | release | release |
| Exact ("Expo (Exact)", expo/exact) | commit 36d9b3271a84798c05ec074a32bc71bb530e8832, no releases | release | release |
| React Native | 0.89.0 | release | release |
| React Native + Loom | 0.89.0-rc.4 (source ac77996a843570701fb76856da9382f91c78fe0c) | release | release |
| Whisker | 0.19.4 (whisker-safe-area 0.14.9) | release | release |
| NitroUI | 0.5.0 | release | release; its list cannot open on this simulator (see below) |

Host: Apple M3 Max, 48 GB, macOS 27.3 (26C60), Xcode 27.2 (27B52).
Android: emulator 37.2.12.0, Android 16 (BE2A.250530.026.D1, arm64, Google Play image), Pixel 9 profile, 4 cores, 4096 MB, host GPU, 1080x2424 at 420 dpi, 60 Hz.
iOS: iPhone 17 Pro simulator, iOS 26.0 beta (23A5260l).
Whisker's Android id is `com.saldoa.bench.whisker`, because its Kotlin package cannot start with the keyword `in`.

**NitroUI on this simulator:** the crash is not NitroUI's. iOS 26.0 beta (23A5260l) misreads `String.utf8Span` in binaries built with Xcode 27.2; a short Swift program without NitroUI crashes or returns wrong values the same way. Use a release iOS runtime.

## Run it

Build and install each app, then (Python 3 with `perfetto` and `psutil`):

    emulator -avd SaldoaBench -no-window -no-snapshot -no-boot-anim -no-audio -gpu host -port 5560
    caffeinate -i python tools/bench_android.py --rounds 5 --launches 4 --out NAME --apps flutter,nsh,exact,reactnative,loom,whisker,nitroui
    caffeinate -i python tools/bench_ios.py --rounds 5 --launches 3 --out NAME
    python tools/summarize.py results/android/raw/NAME.jsonl
    python tools/rank.py results/android/raw/NAME.jsonl

Before `bench_ios.py`, run `xcodebuild build-for-testing` on `tools/ios-runner` with `-derivedDataPath tools/ios-runner/build`.
Keep the emulator headless: macOS drops a windowed one to priority 4 when the display sleeps, which made everything about four times slower.
Each Android row records the host load and the emulator's priority so a bad run shows.

## Data

- `results/android/raw/main2.jsonl`: the Android run that is ranked (5 rounds, 175 rows).
- `results/android/raw/dartnative1.jsonl`: DartNative, run later the same evening with Flutter and NSH as controls. The ranking uses only its DartNative rows.
- `results/android/raw/main1.jsonl`: **discarded**, kept for transparency. The display slept partway through it.
- `results/ios/raw/main.jsonl`: the iOS run (5 rounds, 140 rows). NitroUI's session rows have `"alive": false`; ignore their `open_cpu_ms`.

## Method

- **ready_ms, Android:** from the launch request to the first frame after the app logs `home_ready`, or the system's Displayed time if later (SurfaceFlinger trace).
- **ready_ms, iOS:** from process creation to the `home_ready` log line.
- **CPU:** the app process's user and system time. **Memory:** PSS on Android, physical footprint on iOS.
- **Score:** see `tools/rank.py`. Frame rate and app size are not scored.
- iOS scroll and tap CPU includes XCTest's accessibility work, and XCTest paces apps differently, so do not compare it. No frame rate is claimed on iOS.
- Exact draws for about 400 ms after each press by design (`ExactView.kt`, `HOLD_MS`), which raises its CPU per tap.

`tools/ios-runner` is adapted from [whiskerrs/benchmarks](https://github.com/whiskerrs/benchmarks) (MIT, copyright 2026 itome).
