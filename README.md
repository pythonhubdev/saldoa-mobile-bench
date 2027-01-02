# Saldoa framework benchmarks

The same app (SPEC2.md: Welcome, Home and an Activity list with 10,000 rows) built in many frameworks and measured on real
phones and in Chrome. These are results for this app's screens, not a general ranking.

| Where | What | Latest results and method |
| --- | --- | --- |
| Android | 11 frameworks on a real phone | [results/v3/android/RUN5.md](results/v3/android/RUN5.md), [METHODOLOGY-v3.md](METHODOLOGY-v3.md) |
| iPhone | 11 frameworks on an iPhone 15 Pro Max | [METHODOLOGY-v3-ios.md](METHODOLOGY-v3-ios.md), raw data in [results/v3/ios/raw](results/v3/ios/raw) |
| Web | TanStack Start (React and Solid), One, Octane, NSH, Flutter and Rune in Chrome, one max build each | [web/results/web/README.md](web/results/web/README.md) |

The web benchmark (`web/`) was added on 2 January 2027 with its own commit history, minus build logs, old lockfiles and
superseded screenshots. Phone serials and signing details go in `local.env`, which is not in git: `SERIAL`, `DEVICE`,
`TEAM_ID`, `SIGN_ID`.

# Mobile, earlier versions

## v2 (16 December 2026): the redesign's Welcome, Home and Activity screens

Three screens from the Saldoa redesign (Doop canvas), built the same way in nine frameworks: [SPEC2.md](SPEC2.md).
What is measured and why, what is fair and what is not, and every deviation per app: [METHODOLOGY.md](METHODOLOGY.md).
The Mi 11X Pro and iPhone 15 Pro Max runs are the real devices; the emulator and Simulator charts are for ordering only.

| Chart | Data |
| --- | --- |
| Android emulator, 10 frameworks × 6 rounds: [results/android2/emulator-run3.png](results/android2/emulator-run3.png), [table](results/android2/emulator-run3.md) | `results/android2/raw/emu3.jsonl`, `emu3-dartnative.jsonl` |
| **Real phone:** Mi 11X Pro (Snapdragon 870, Android 14, 120 Hz), 9 frameworks × 6 rounds: [results/android2/mi11xpro-run1.png](results/android2/mi11xpro-run1.png), [table](results/android2/mi11xpro-run1.md) | `results/android2/raw/mi11xpro1.jsonl` |
| **Real phone, run 2 (17 Dec):** same phone and apps, 9 × 6 rounds, now also app CPU per tap and per fling (from /proc, to compare with the iPhone). Same top three as run 1: [results/android2/mi11xpro-run2.png](results/android2/mi11xpro-run2.png), [table](results/android2/mi11xpro-run2.md); overall score `tools/rank2.py results/android2/mi11xpro-run2.json` | `results/android2/raw/mi11xpro2.jsonl` (rounds 4–6 continued with `--first-round 3` after the runner was stopped; the half-done round was discarded) |
| **Real iPhone:** iPhone 15 Pro Max (iOS 27.3), 9 frameworks × 3 rounds × 5 iterations (launch, CPU, memory), plus one Instruments Animation Hitches pass per app (hitch time): [results/ios2/iphone-run1.png](results/ios2/iphone-run1.png), [table](results/ios2/iphone-run1.md); overall score: `tools/rank2_iphone.py results/ios2/iphone-run1.json` | `results/ios2/raw/iphone1.jsonl`, `iphone1-whisker.jsonl`, `iphone1-dartnative.jsonl` (rerun once its local-network prompt was handled; the blocked first run is in `iphone1-dartnative-blocked.jsonl`), `iphone1-frames.jsonl` |
| iOS Simulator, 8 frameworks × 5 rounds: [results/ios2/simulator-run1.png](results/ios2/simulator-run1.png), [table](results/ios2/simulator-run1.md) | `results/ios2/raw/sim1.jsonl` |

`emu1.jsonl` (5 apps) and `emu2.jsonl` (6 apps) are earlier emulator runs from the same night, before every port was done.

### Versions

| Framework | Version | Android | iOS Simulator |
| --- | --- | --- | --- |
| Flutter | 3.50.3 | release | debug only (Flutter cannot build release for the Simulator) |
| React Native | 0.89.1, React 19.3.1, React Compiler | release, R8 + resource shrinking | release |
| React Native + Loom | Loom main (packed as `vendor/react-native-loom-25b88916.tgz`), React Native 0.89.0 | release, R8 + resource shrinking | release |
| NitroUI | 0.6.1, React 19.3.0 | release | release |
| One | 3.10.0, React Compiler | release | release |
| NSH (TypeScript and Rust) | 0.9.0 (24aaed6) | release | release |
| Whisker | 0.19.4 | release | release |
| Exact (expo/exact) | b38e53892cf14b96d68e3045fa868f5c01bb240a, CLI 0.1.0 | app-drop (not debuggable) | not built: see below |
| DartNative | 1.14.0 (framework edition 06d086d5a8ade21f) | profile: the free licence tier refuses a release build at launch | not reported: debug only, and it stops drawing after the first frame |

Host: Apple M3 Max, 48 GB, macOS 27.3 (26C60), Xcode 27.3 (27C47).
Android: emulator 37.2.12.0, AVD `SaldoaBench` (Android 16, arm64, Pixel 9 profile, 1080x2424, 60 Hz), headless, host GPU.
iOS: Simulator iPhone 17, iOS 27.3 (24C64).

**Exact on the iOS Simulator:** its new CLI builds a Simulator app only by stamping a prebuilt development host,
which refuses apps with a TypeScript data module or a native module (both needed here); a per-app native iOS build
is only offered for devices. It will be measured on the iPhone.

### Run it

Build: `tools/build/ios_sim_v2.sh` (iOS Simulator); Android release builds are each framework's own command
(see METHODOLOGY.md). Python 3 with `perfetto`, `psutil` and `matplotlib` (`.toolchains/venv`).

    emulator -avd SaldoaBench -no-window -no-snapshot -no-boot-anim -no-audio -gpu host -port 5560
    caffeinate -ims python tools/bench2_android.py --rounds 6 --out NAME
    python tools/report2.py results/android2/raw/NAME.jsonl --title "..." --out results/android2/NAME

    # A phone that refuses `adb shell input` (MIUI/HyperOS without a SIM): install tools/gesture/gesture.apk
    # (tools/gesture/build.sh), switch on "Saldoa bench gestures" in Accessibility, calibrate POINTS, then:
    SERIAL=... INPUT=gesture HZ=120 POINTS='{"LOG_IN":[850,2268],...}' python tools/bench2_android.py --kind phone --out NAME
    python tools/report2.py results/android2/raw/NAME.jsonl --hz 120 --title "..." --out results/android2/NAME

    xcodebuild build-for-testing -project tools/ios-runner/SaldoaBench.xcodeproj -scheme SaldoaBench \
      -destination id=SIM_UDID -derivedDataPath tools/ios-runner/build IPHONEOS_DEPLOYMENT_TARGET=27.0
    SIM=SIM_UDID caffeinate -ims python tools/bench2_ios.py --rounds 5 --launches 4 --out NAME
    python tools/report2_ios.py results/ios2/raw/NAME.jsonl --title "..." --out results/ios2/NAME

DartNative reads its licence key from `dn config`; if your shell sets `XDG_CONFIG_HOME`, set it the same way when
building, or the build carries no key.

Nothing else should build or run while a benchmark measures; each row records the host's load.

---

## v1 (10 December 2026)

Two Saldoa screens built the same way in nine frameworks, measured on a real iPhone and the Android Emulator (10 December 2026).
The shared app specification is [SPEC.md](SPEC.md). **The Android numbers come from an emulator, not a phone.**

### Versions

| Framework | Version | Android | iPhone |
| --- | --- | --- | --- |
| Flutter | 3.50.2 (Dart 3.14.2) | release | release |
| DartNative | 1.12.0 (Dart 3.12.2), needs a licence key | release | release |
| NSH ("NativeShell", longbridge/nsh) | 0.9.0, in Rust (`apps/nsh-rust`) and TypeScript (`apps/nsh`) | release, both | release, both |
| Exact ("Expo (Exact)", expo/exact) | commit 36d9b3271a84798c05ec074a32bc71bb530e8832, no releases | release | release |
| React Native | 0.89.0 with React Compiler | release | release |
| React Native + Loom | 0.89.0-rc.4 (source ac77996a843570701fb76856da9382f91c78fe0c) with React Compiler | release | release |
| Whisker | 0.19.4 (whisker-safe-area 0.14.9) | release | release |
| NitroUI | 0.5.0 | release | release |
| One | 3.2.4 with React Compiler | not built: needs a Linux x86_64 host | release |

Host: Apple M3 Max, 48 GB, macOS 27.3 (26C60), Xcode 27.2 (27B52).
iPhone: iPhone 15 Pro Max, iOS 27.3 beta (24C5049f).
Android: emulator 37.2.12.0, Android 16 (BE2A.250530.026.D1, arm64, Google Play image), Pixel 9 profile, 4 cores, 4096 MB, host GPU, 1080x2424 at 420 dpi, 60 Hz.
Whisker's Android id is `com.saldoa.bench.whisker`, because its Kotlin package cannot start with the keyword `in`.

**NitroUI on an old simulator:** its list crashes on iOS 26.0 beta (23A5260l), which misreads `String.utf8Span` in binaries built with Xcode 27.2. A short Swift program without NitroUI fails the same way. It works on iOS 27.2 and 27.3.

### Run it

Build and install each app, then (Python 3 with `perfetto` and `psutil`):

    emulator -avd SaldoaBench -no-window -no-snapshot -no-boot-anim -no-audio -gpu host -port 5560
    caffeinate -i python tools/bench_android.py --rounds 5 --launches 4 --out NAME --apps flutter,nsh,exact,reactnative,loom,whisker,nitroui
    caffeinate -i python tools/bench_ios.py --rounds 5 --launches 3 --out NAME
    python tools/summarize.py results/android/raw/NAME.jsonl
    python tools/rank.py results/android/raw/NAME.jsonl

On an iPhone (unlocked, Auto-Lock off, Do Not Disturb on), with one signed `<app>.app` per framework in DIR:

    python tools/bench_iphone.py --device UDID --apps-dir DIR --apps nshrust,flutter,... --rounds 3 --out NAME
    python tools/rank_iphone.py results/iphone/raw/NAME.jsonl

It expects `tools/ios-runner` built for testing on that phone into `tools/ios-runner/build/dev`, with `IPHONEOS_DEPLOYMENT_TARGET=27.0`.
Before `bench_ios.py`, run `xcodebuild build-for-testing` on `tools/ios-runner` with `-derivedDataPath tools/ios-runner/build`.
Keep the emulator headless: macOS drops a windowed one to priority 4 when the display sleeps, which made everything about four times slower.
Each Android row records the host load and the emulator's priority so a bad run shows.

### Data

- `results/iphone/raw/nshts.jsonl` and `results/android/raw/nshts.jsonl`: NSH in TypeScript and Rust side by side. The published ranking uses TypeScript: its iPhone rows from here and its Android rows from `final1.jsonl`, with Rust left out.
- `results/iphone/raw/final1.jsonl` and `final1-whisker.jsonl`: the iPhone run that is ranked (3 rounds). Whisker's round 0 failed and was repeated.
- `results/android/raw/final1.jsonl`: **the Android run that is ranked** (5 rounds).
- Everything below is from before the apps were changed to follow the frameworks' performance guides, and is superseded.
- `results/android/raw/main2.jsonl`: the first Android run (5 rounds, 175 rows).
- `results/android/raw/dartnative1.jsonl`: DartNative, run later the same evening with Flutter and NSH as controls. 
- `results/android/raw/main1.jsonl`: **discarded**, kept for transparency. The display slept partway through it.
- `results/ios/raw/main.jsonl`: the iOS run (5 rounds, 140 rows). NitroUI's session rows have `"alive": false`; ignore their `open_cpu_ms`.

### Method

- **ready_ms, Android:** from the launch request to the first frame after the app logs `home_ready`, or the system's Displayed time if later (SurfaceFlinger trace).
- **ready_ms, iOS:** from process creation to the `home_ready` log line.
- **launch, iPhone:** XCTApplicationLaunchMetric, process start to first frame, which can come before the content.
- **iPhone touches** go through SpringBoard's coordinate space. Asking the app for coordinates makes XCTest walk its accessibility tree on every touch, which more than doubled the CPU measured.
- **CPU:** the app process's user and system time. **Memory:** PSS on Android, physical footprint on iOS.
- **Score:** see `tools/rank.py`. Frame rate and app size are not scored.
- iOS scroll and tap CPU includes XCTest's accessibility work, and XCTest paces apps differently, so do not compare it. No frame rate is claimed on iOS.
- Exact draws for about 400 ms after each press by design (`ExactView.kt`, `HOLD_MS`), which raises its CPU per tap.

`tools/ios-runner` is adapted from [whiskerrs/benchmarks](https://github.com/whiskerrs/benchmarks) (MIT, copyright 2026 itome).

### Build scripts

`tools/build/` holds the scripts used to build and sign every app, copied as run. Set TEAM_ID to your Apple team; `$S` is a scratch folder.

NSH in TypeScript builds its trimmed release runner only with `BINDGEN_EXTRA_CLANG_ARGS_aarch64_apple_ios="-isysroot $(xcrun --sdk iphoneos --show-sdk-path)"` set; without it `nsh package` warns and silently ships the larger prebuilt one.
