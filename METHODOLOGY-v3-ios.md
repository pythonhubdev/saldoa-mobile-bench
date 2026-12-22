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
  are in `results/v3/VERSIONS.md` (see the amendment below for the versions actually measured).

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

- XCTest's CPU numbers include the app's share of XCTest's UI queries; they are work, not latency.
- XCTHitchMetric reports zero on this phone, so frames and hitches come from the Instruments pass only.
- There is no input-to-frame latency and no blank-row measure on iOS here.

## Amendment, 22 December 2026, 23:59 IST (before any measurement)

Versions: the iPhone apps were rebuilt on 22 December to match Android run 3: Flutter 3.50.4, One 3.19.0, Rune
f0dd562, NitroUI with React 19.3.0; the other frameworks as in `results/v3/VERSIONS.md`. Metrics, passes, touches and
6 rounds (rotated and alternated order) are unchanged from the plan above.

Phone settings for the whole run: Do Not Disturb on, Auto-Lock never, Low Power Mode off, charging, Wi-Fi on (a free
developer account's apps are only allowed to open after the phone has checked the developer online).

Checks added, applied to every pass by the harness (`tools/v3/bench3_iphone.py`):
- Before each pass a small test (`StateTests`) reads the phone's thermal state, Low Power Mode, battery and any
  system alert on screen. A pass starts only at nominal thermal state (the harness waits, up to an hour at a time, for the
  phone to cool), and the same test runs again after the pass; a pass with a thermal state above nominal at either
  end, Low Power Mode on, or an alert on screen does not count. Battery level and thermal state are kept with every
  pass. There is no battery-level gate: with Low Power Mode off an iPhone's speed does not depend on its charge,
  while heat (from charging, for example) does throttle it, which the thermal gate covers (decided 23 Dec, 00:13,
  before measuring).
- Each pass keeps named screenshots: Welcome, Home and Activity in the frame pass (taken between phases, outside the
  measured windows), and Home and Activity at the end of the metric tests. Each is compared with that app's reference
  screenshot, taken in the smoke test before the run and checked by eye; the status bar is not compared, and for
  Activity after flings only the header and filter chips are. A screenshot that does not match (wrong screen, an
  alert or a banner over the app, an app that closed) makes the pass fail.
- Repeat rule: a pass that fails any check (non-zero exit, a crash or the app no longer in front, missing metrics,
  not all five phases, a screenshot that does not match, an alert, thermal state above nominal) is repeated at once,
  up to 2 times. Every attempt stays in the raw files; earlier ones carry `repeated_because`, and only rows marked
  `valid` are used. A pass still failing after three attempts is tried again at the end of the run, so no round is
  dropped without retrying; any that remains missing is reported with its cause.
- Frame pass recording: Instruments' Hitches and Display instruments (the two that give the hitches and the
  frames shown on the built-in display, the tables this pass has always used) instead of the whole Animation
  Hitches template, attached to the app's process instead of recording every process. The host launches the app
  fresh, attaches Instruments, and the journey then runs on that app (it no longer relaunches it; no phase includes
  the launch). Recording every process made the phone stream about 18 GB to the Mac per pass, during the journey
  and for about 5 minutes after it (measured on the USB link, 23 Dec 02:13-02:22), which also loads the phone while
  it is being measured; attached, the trace is about 90 MB. Frames are still those of the whole built-in display.
  Check on Flutter: all-process fling 4,117 frames, 1 hitch; attached 4,076 frames, 0 hitches. The recording is
  stopped a few seconds after the journey ends.
- Launch: on this phone XCTApplicationLaunchMetric sometimes returns no values even though the test passes. Probe
  before the run (`tools/v3/launch_probe.sh`, 23 Dec 01:58-02:10, one measured launch per test run): Flutter, the
  fastest launcher, came back empty in 6 of 10 runs; Lynx, the slowest, in 6 of 10; a 2 s pause before each launch
  did not change it (Flutter 5 of 10, then removed). A whole run is empty or complete, never part of its
  iterations, and XCTest's own launch-to-idle times are the same in empty and complete runs; the complete runs'
  values are tight (Flutter 0.194-0.216 s, Lynx 0.238-0.258 s) and match the smoke test. So the dropout is the
  tool's and does not depend on how fast the app launches. When it happens the launch test alone is run again on
  the same install, up to 8 times, and the first run with all 5 values is kept; the number of empty runs is
  recorded with every pass, and empty rates are compared across apps in the report.
- The run is detached from any session (`tools/v3/run_iphone.sh` in `screen`), with a watchdog that restarts a hung
  or stopped run where it left off. Nothing else is put on the phone's screen during the run.
