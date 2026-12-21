# Methodology v3 (iPhone), 22 December 2026

Written before the iPhone run. The apps are the v3 apps (`METHODOLOGY-v3.md`, SPEC2.md), built for iPhone with each
framework's own release command (`tools/build/ios_device_v3.sh`; Lynx and Rune in their READMEs). The measuring
method is the v2 iPhone method, unchanged, now run in every round. iOS has no equivalent of the Android v3 tools
(Perfetto app traces, 120 Hz screen recording with the magenta sentinel, Pointer location), so the iPhone numbers are
a different set of metrics and are not compared with Android's.

Device: iPhone 15 Pro Max (ProMotion, 120 Hz), cable to the same Mac, Developer Mode on, Auto-Lock off, charging.
Each app's Info.plist sets `CADisableMinimumFrameDurationOnPhone` so it may draw at 120 Hz.

## Builds

- Release builds for `generic/platform=iOS` (arm64), unsigned, then signed for the phone by `tools/build/sign.sh`
  with a free developer account's profiles. A free account has few app ids, so some apps share one
  (`in.saldoa.bench.exact` for One, NSH (TS), Lynx and Rune); each app is installed alone, measured and removed.
- JavaScript tooling as updated on 22 December (`bun update --latest`), type checks with tsrs; versions for both runs
  are in `results/v3/VERSIONS.md`. One is 3.18.1 here (3.15.1 on Android).

## What runs, per round and app

Install, wait 15 s, then two passes, then uninstall. Rounds rotate and alternate the app order, as on Android.

1. **XCTest metrics** (`Device2Tests`, 5 measured iterations each):
   - `testLaunch`: XCTApplicationLaunchMetric, process start to first frame.
   - `testHome`: 8 eye taps per iteration; app CPU time and instructions, memory (physical footprint).
   - `testChips`: 8 filter-chip taps on Activity (each rebuilds the 10,000-row list); CPU, memory.
   - `testFling`: 4 flings down Activity per iteration; CPU, memory.
2. **Frame pass** (`Trace2Tests` under Instruments' Animation Hitches template, whole phone): Log in, 16 eye taps,
   Activity tab, 16 chip taps, 12 flings. Per phase: frames shown on the built-in display, and Instruments' hitches
   (frames shown later than their deadline) attributed to the app's process, count and total ms.

Touches are XCUITest coordinate taps and drags through SpringBoard's coordinate space (the same points for every app,
430 x 932 pt, checked on screenshots for each app before the run).

## Rounds and repeat rule

6 rounds. A pass that fails (non-zero exit, missing metrics, or not all five phases) is repeated at once, up to 2
times; earlier attempts stay in the raw files with `repeated_because`. Medians over all measured iterations of all
rounds; tie rule and ranking as in `METHODOLOGY-v3.md`.

## Known limits

- XCTest's CPU numbers include the app's share of XCTest's accessibility queries; they are work, not latency.
- XCTHitchMetric reports zero on this phone, so frames and hitches come from the Instruments pass only.
- There is no input-to-frame latency and no blank-row measure on iOS here.
