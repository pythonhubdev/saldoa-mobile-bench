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
  Added 23 Dec 04:15, during round 1 (no values changed): the probe ran one launch per test, so it could not show
  that the dropout is per launch. In a 5-launch run XCTest warns "Received unexpected number of metrics: 0 in
  iteration with index N"; when the first launch is missed the whole run comes back empty, and when a later one is
  missed the run has fewer than 5 values (seen once: Whisker, 3 of 5). Such a run is counted as incomplete and
  rerun like an empty one; only runs with all 5 values are used. Every launch rerun's xcodebuild output is kept in
  `data/launch-runs/`. A rerun is stopped after 2 minutes (a normal one takes about 30 s): more than once xcodebuild hung for
  minutes collecting device diagnostics after the test had passed and printed its values, and the result bundle was
  never written. When that happens the values XCTest printed for that run (the same measurement, to the
  microsecond) are used, and the row is marked `"source": "xcodebuild output"`.
- The run is detached from any session (`tools/v3/run_iphone.sh` in `screen`), with a watchdog that restarts a hung
  or stopped run where it left off. Nothing else is put on the phone's screen during the run.

### Run log notes (23 December 2026, during round 1)

- 04:09: I restarted the detached run by hand so the launch-rerun change above took effect. Stopping the old run
  loop by its `screen` name did not stop it (the name also matched the keep-awake session), so from 04:10:35 to
  04:29 two copies of the harness drove the phone at once. Every pass that finished in that window (Whisker timing
  and frame passes, a Whisker timing failure, a DartNative timing pass) is marked `"valid": false` with a
  `"discarded"` reason in the raw files and measured again; no pass from before 04:10:35 was affected (each pass
  ran alone, and the second copy's first step on the phone came after it). `tools/v3/run_iphone.sh` now refuses to
  start while another copy or another harness process is running.
- 05:00: Lynx's timing pass ended at thermal "fair" twice in a row (it started at nominal both times). A repeat
  after a pass that ended warm, and every make-up pass, now waits for nominal and then 5 minutes more, and checks
  nominal again, before it starts. Nothing about the passes themselves changed. Restarted while the run was only
  waiting for the phone to cool.
- 05:14: a Lynx timing pass finished all four tests at 05:07:06 (all passed), then xcodebuild spent over 10 minutes
  in device diagnostics collection (`devicectl diagnose`, a sysdiagnose-like capture on the phone) before writing
  its results; the earlier hangs were the same step. That capture also works the phone between passes. Every
  xcodebuild run (timing, launch reruns, frame pass, phone state) now passes `-collect-test-diagnostics never`.
  The hung pass was stopped and is measured again; it has no row in the raw files.

### Amendment, 23 December 2026, 05:42 IST (thermal gate at the end of a pass)

Lynx's timing pass ended at "fair" on four attempts in a row, each started at "nominal" (two after an extra 5
minutes' rest), with steady numbers (launch 0.226-0.243 s, CPU for 8 chip taps 8.7-9.3 s, fling CPU 4.15-4.23 s,
peak memory about 230 MB): the warming comes from the pass itself (Lynx does by far the most CPU work per tap).
Decided rule, for every app from now on: a pass still starts only at "nominal" (waiting to cool if needed); a pass
that ends at "fair" is accepted and marked `ended_fair`; a pass that ends at "serious" or worse is redone. Every pass
accepted before this was nominal at both ends and meets the rule. For round 1, Lynx's first attempt after the
diagnostics fix that meets it (05:20:17) is used, marked `accepted_by`; the report shows each pass's end state and
compares Lynx's accepted passes with its discarded ones.
- 05:56: Rune's round-1 frame pass failed in analysis: the trace export referred to an id carried by a nested
  element, which the table reader (`tools/bench2_iphone_trace.py`) did not index. It now indexes every id in the
  table first. Re-analysing the Flutter test trace from before the run gives identical frames and hitches.
  The pass is measured again.

### Amendment, 23 December 2026, 07:35 IST (run split over two nights; written before any comparison)

The phone was needed during the day, so the run was stopped cleanly at 07:27, after NSH (TS)'s round-2 frame pass.
Round 1 (all 11 apps, finished 05:59) stands. Round 2 is measured again from the start tonight, so that every round
is measured in one sitting. This morning's partial round 2 (NSH (Rust), Rune, Lynx, DartNative, Whisker, One,
NitroUI and NSH (TS); 05:59-07:27, every pass valid at the first attempt) is moved to
`results/v3/ios/raw/day-check/` and is not used in the results. It is kept only as a day-vs-night check of the same
apps, reported separately. Before resuming: developer trust, lock state, Do Not Disturb and thermal state are
checked, and every app gets a smoke run (it installs, opens and matches its reference screenshots).

## Amendment, 26 December 2026, 03:20 IST (weekend run; written before any weekend data)

Approved by the person on 26 December. Applies to the weekend rerun with the updated frameworks
(`results/v3/VERSIONS.md`). Nothing from the 22-23 December run changes. Until each new measure passes its check
below on the phone, it is not used. A measure that fails its check is reported as not measured, with the reason.

Dropped:
- **CPU per tap and per fling** (`testHome`, `testChips`, `testFling` CPU time and instructions). They count work,
  not delay, and they include the app's share of XCTest's own UI queries.
- **XCTest's launch metric** (`XCTApplicationLaunchMetric`). It is replaced by launch to content below, and it also
  dropped out on this phone (see 22 December).

Added:
1. **Blank rows.** The screen is recorded over the cable while the flings run, using the screen-capture device macOS
   offers for a connected iPhone (`tools/v3/iphone_screenrec.swift`; it writes every frame's capture time). Blank
   rows are counted the same way as on Android: the list's magenta background (the sentinel) showing where rows
   should be. Checks before it is used:
   - It must catch React Native's blank rows. React Native is the app known to show them, from the DartNative
     team's video results and our Android run. A recorder that shows none for React Native is not used.
   - Frame intervals: the capture rate and its spread are read from the frame times. If the capture runs below the
     display's 120 Hz (for example 60 fps), the report says so, and blank rows are a share of the recorded frames.
     Runs with gaps longer than two capture intervals in the fling window are measured again.
2. **Launch to content**, replacing XCTest's launch metric. Launch to Welcome is timed from the launch command
   (`devicectl ... process launch`, host clock) to the first recorded frame showing the Welcome screen. Login to
   Home is timed from the login tap to the first frame showing Home. The apps' own markers (`welcome_ready`,
   `home_ready`, the same as on Android) are recorded alongside and compared with the video. Where they disagree,
   the video is used and the difference is reported.
3. **Hitch time per second of scrolling**: Instruments' hitch time in the fling phase, divided by the time the list
   was moving (the same quantity as Whisker ShopBench's hitch ratio, in ms per s).
4. **Memory after returning Home**: the app's physical footprint about 2 s after going back from Activity (with its
   10,000 rows) to Home.
5. **Tap to response**, only if Instruments shows the touch and the first frame that answers it with timestamps
   proved accurate against the screen recording. Otherwise it is reported as not measured.

Test before the run: React Native and one other app, when the iPhone is connected. The results of these tests stay
out of the results files.

## Amendment, 31 December 2026, 21:50 IST (iPhone run 2; written before any run-2 data)

The weekend run of the 26 December amendment never took place, so no data exists under it. This run is the first to use
its measures. That amendment stands, including its checks on the phone before a measure is used, except as changed here.

- **Versions**: the same as Android run 6 (`results/v3/VERSIONS.md`). All 11 apps are new builds, signed again: the old
  builds no longer exist in the original folder and their free-signing profiles expired on 28 December.
- **Order.** The app order was rotated and reversed from round to round. It is now shuffled for every round from a
  recorded seed, as on Android (`run_iphone.sh` needs `SEED`; every row stores it). Seed for this run: 20261231.
- **A missing recording fails the frame pass.** Launch to content, blank rows and the moving time exist only in the
  cable recording, so a frame pass without all three is repeated like any other failed pass, and listed.
- **Recording gaps are reported, not repeated.** The 26 December text repeats a pass whose fling window has a gap longer
  than two capture intervals. A gap can also be the app itself not drawing, so that rule would discard an app's worst
  passes. The count is shown per app instead.
- **Login to Home is not measured.** The analysis has no measure for it, and the recording's clock is tied to the
  test log only through the login phase it would time.
- **Memory after returning Home** is read 10 s after the Home tap (the test's code), not about 2 s as written.
- **Tap to response is not measured.** Its check (touch timestamps proved against the recording) has not been done.
- **Ranking.** Six tests, equal weights, ties as before (under 8.3 ms apart for times, or overlapping per-round IQRs):
  1 launch to content; 2 eye toggle hitches; 3 filter chip hitches; 4 fling hitches per second of motion; 5 blank rows;
  6 memory (its place is the average of peak in Activity, after flings, and after returning Home). Shown, not ranked:
  first screen change to Welcome drawn, largest blank area, recording interval and gaps. A measure that fails its
  phone check leaves the ranking, with the reason.

`tools/v3/report3_iphone.py` now reports these measures. The 22-23 December report is kept as written.
