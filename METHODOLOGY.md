# Methodology, challenged (benchmark v2, 16 December 2026)

This page asks three questions of the old benchmark, of DartNative's published benchmarks, and of the new harness:
are the metrics meaningful, is the comparison fair, and can the method distort the result? It then says what v2
measures and what it still cannot.

## 1. What was wrong with v1

| v1 metric | Problem | v2 |
| --- | --- | --- |
| CPU ms per tap | Measures energy, not what a person feels. A framework that moves work to a background thread, or batches it, can use more CPU and still answer sooner, or the reverse. It also counted in 10 ms clock ticks, coarse next to a 16.7 ms frame. | Replaced by **input-to-render latency**: from the input event's own timestamp to the first frame of the app the display shows after the app received it. P50, P95 and P99. |
| Scroll CPU % | Same objection. A list that renders blank rows does less work and looks better on CPU. | Replaced by **frame intervals** during flings and slow drags (P50/P90/P95/P99), **dropped frames** per fling, and the **share of frames that missed their deadline**. |
| fps, p95 gap | Close to right, but gaps under 1 ms were dropped and over 500 ms counted as idle, so a long stall vanished from the data. | Each fling is followed until the screen is still for 250 ms; every interval inside counts. |
| Launch "ready" with a tap to nudge SurfaceFlinger | The nudge tap itself made a frame, which could be counted as the ready frame. | Launch is read from the first presented frame at or after the Welcome marker, with no nudge: v2's flow taps Log in a few seconds later, which closes the gap. |
| Score = geometric mean of four parts | Equal weights are an opinion. | Kept only as a summary; every metric is shown on its own, and the charts do not combine them. |

## 2. DartNative's benchmarks, read critically

Their scrollable benchmark (vendor-authored, run on real phones, release builds) is a good model in several ways:
pinned versions, release builds, `cmd package compile -m speed-profile`, real devices only, and an honest list of
"things that could mislead". We follow those choices. Where we disagree:

- **The headline frame metric is the median ("typical frame").** Medians hide exactly what a person notices: the slow
  frames. They also chose not to compare Android's P90/P95/P99 and late-frame counts. We report the tail (P95/P99)
  and dropped frames, because "slightly faster but janky" is not a win.
- **n = 3 launches, median only, no spread.** Differences such as 0.50 ms vs 0.58 ms on iPhone are within run-to-run
  noise. We run six rounds, keep every sample, and show the spread across rounds.
- **"Typical frame" is UI-thread time only.** For React Native it leaves out the JavaScript thread, where most of
  the work happens. We measure at the display (present fences), which is the same for every architecture.
- **Blank areas were counted by hand from videos.** That is the one place their RN contender looked worst, and it is
  qualitative. Blank rows matter (see 4), but need a number.
- **The fling driver differs by platform** (adb swipes on Android, an in-app driver on iOS). Neither is a finger.
  Ours uses `adb input swipe` on Android, the same for every app.

## 3. Is v2 fair?

- **Same screens, same data, same fonts and icons** in every app (SPEC2.md), written the way each framework's own
  guides recommend. Where a framework cannot do something, the app says so in a comment and the results list it.
- **Release builds everywhere on Android.** R8 and resource shrinking on for every app that has a Java/Kotlin layer
  (the React Native fixes: R8 + shrinking, `SafeAreaProvider initialMetrics`, `FlatList windowSize={2}`).
- **Same order effects for all**: rounds rotate and reverse the app order; each round starts every app cold, after
  `am force-stop`; the Java/Kotlin side of each app is AOT-compiled (`speed`) so ART's JIT is not a variable; one
  warm-up run per app is thrown away.
- **Measured outside the app.** Nothing relies on a framework's own FPS counter or timing. Frames are the present
  fences SurfaceFlinger records for the app's layers; input times come from the platform's `deliverInputEvent`
  trace point, which carries the event's own timestamp.

Known unfairness that remains:

- **windowSize={2} trades blank rows for speed.** It renders only about one screen beyond the viewport, so a fast
  fling can outrun it. Frame metrics cannot see blank rows: a blank row is cheap to draw. Until a blank-area
  measure exists for every app, React Native's and Loom's scroll numbers should be read with that in mind.
- **Not every app could match the spec exactly.** NitroUI: no letter spacing, no carousel snapping, the system font
  in the search field, EaseOut in place of the spec's curve. React Native and Loom draw the sparkline as a PNG.
  These make those apps slightly cheaper, not dearer.
- **Whisker 0.19.4** resolves `font-family` on Android with `Typeface.create(name)`, which finds only system fonts,
  so Whisker's text is Roboto there, not Geist or Source Serif (the icon font is drawn as inline SVG instead).
  whisker-svg has no gradients, so its sparkline area is a flat 8 % tint.
- **NSH in Rust** draws the sparkline on a canvas (as NSH in TypeScript does); an inline SVG with a gradient did not
  render on Android.
- **Exact** (expo/exact at b38e53892c, CLI 0.1.0) needed four changes to open on Android, each commented in
  `apps/exact/app.contract`: no keyframe animation (the Welcome rise-in is left out), no `scrollIntoView` (a filter
  change keeps the list's offset), the logo written out at each use instead of as a component, and the Companion
  sparkle drawn at 16 pt instead of 14 (both of the last two failed with the same "Table" refusal at launch).
  Its markers go through a 10-line native module (`apps/exact/modules/benchlog`), because `console.log` in the
  data module does not reach logcat. Its list also adds a 16 dp side inset of its own, and its search field keeps
  Android's default grey background.
- **The Mi 11X Pro is driven through an accessibility service, not `adb shell input`.** HyperOS refuses shell
  input injection (and raw writes to the touchscreen device) unless "USB debugging (Security settings)" is on, which
  needs a SIM. `tools/gesture` performs the same taps and swipes with `dispatchGesture`. Two consequences: with any
  accessibility service on, some frameworks build an accessibility tree (Flutter and DartNative do; others may), which
  costs them work most users would not pay; and Exact is missing from the phone run: its buttons did not respond to the helper's gestures or to a finger (checked by hand on 16 Dec), and its log shows no crash, so the Exact build itself does not take touches on this phone. It does on the emulator.
  Android 14 traces do not name each input event's action, so a run of events with no gap over 300 ms is taken as
  one gesture (first event down, last up); every gesture the harness sends is at least 600 ms from the next.
  Tap points were recalibrated for the phone (1080x2400, density 352) and checked on screenshots for every app.
- **DartNative on the emulator is a profile build.** The release build opens to "App Temporarily Unavailable": its
  launch check refuses it on the key's free tier. Profile is AOT-compiled like release but starts the Dart VM
  service and keeps timeline hooks, so its cold launch (262 ms) overstates release; its taps and frames should be
  close. On the Simulator DartNative can only build debug, which stops drawing after the first frame, so it is
  not reported there.
  *Correction, 26 December 2026 (the text above is kept as written on 16 December):* the v2 DartNative builds were
  profile builds because our release build failed its launch check with the key we had then. DartNative's team says
  the free Community licence allows release builds. All v3 DartNative builds (Android runs 1 to 5 and the iPhone)
  are release builds with a licensed key; see `apps/dartnative/README.md`.
- **Loom runs React Native 0.89.0**, because its latest code supports only that; plain React Native runs 0.89.1.
- **NitroUI runs React 19.3.0**: its runtime pins that version, and 19.3.1 crashed at start with two copies of React.

## 4. Can the method distort the result?

- **The emulator is not a phone.** It renders through the Mac's GPU, its CPU is scheduled by macOS, and the display
  is 60 Hz. Absolute numbers mean nothing for users; only the order of apps under identical conditions means
  something, and even that can change on a phone with a slow GPU or a 90/120 Hz panel. That is why there are two
  charts: emulator (tonight) and real device (to follow).
- **The iOS Simulator is weaker still.** It runs the app as a Mac process; there is no display pipeline to measure,
  and Flutter (and DartNative) cannot run release or profile builds there, only debug (JIT). We report launch time,
  memory and CPU from the Simulator and nothing about frames. The journey is an XCUITest (`Journey2Tests`) that
  taps by coordinates through SpringBoard, so XCTest never walks the app's accessibility tree; Welcome to Home and
  Home to Activity run from the start of the tap phase to the screen's marker, and so include XCTest's own tap
  dispatch, a few hundred ms that is the same for every app. CPU per tap there is work, not latency.
- **Markers do not take the same path in every app.** Most write to logcat or the unified log from the frame or
  effect that shows the screen. Exact writes through an async native module, NSH in Rust and Whisker through
  syslog on iOS, and One on iOS only to stdout, which the harness reads through `simctl launch --console-pty`
  (timed when the line reaches the host). On Android every screen time is the first presented frame at or after
  the marker, so a late marker can only make an app look slower, never faster.
- **`adb shell input` starts a Java process for each command** (about 100 to 300 ms). v1 measured from before that
  command; v2 measures from the event's own timestamp, so the tool's start-up is excluded.
- **Synthetic swipes are straight lines at constant speed.** Each framework turns the same swipe into a different
  fling velocity and distance, so one framework may scroll further and render more rows per fling. v2 compares
  intervals and the share of dropped frames, which do not depend on fling length, and reports frames per fling.
- **The first frame after an input is not always the answer.** A framework that draws a pressed state first would
  look faster. None of these apps draws a pressed state on the controls we tap (eye, chips), so the first frame is
  the answer. For screen changes (Log in, Activity tab) we use the first frame at or after the screen's marker.
- **Frame Timeline (Android's per-frame deadline data) does not work on this emulator image**: every frame comes
  back without a layer and marked janky. Deadline misses are therefore computed from present intervals: an interval
  of n vsyncs means n - 1 frames missed. On a phone we will use Frame Timeline as a cross-check.
- **Frame build and render time cannot be read the same way for every framework.** Flutter dequeues its next buffer
  a frame early, One draws with Dawn on its own thread, React Native builds on a JS thread first. v2 splits each tap
  into two parts that every framework shares: input to the app queuing the frame (build and record), and queue to
  the display presenting it (GPU and compositor).
- **Host load.** The harness waits when the Mac's 1-minute load is above 12, and logs the load with each row.
  Nothing else was built or run while it measured.

- **The iPhone run (v2) uses XCTest's own metrics** (`tools/bench2_iphone.py`, `Device2Tests`): launch, and app CPU
  and physical memory around 8 eye taps on Home, 8 filter-chip taps on Activity and 4 flings on Activity, 5 iterations
  each. XCTHitchMetric reported 0 for every app (as it did in v1), so it is not shown; frames will come from an
  Instruments (Animation Hitches) pass, `tools/bench2_iphone_trace.py`. A free developer account keeps three apps on
  the phone and ten app ids a week, so each app is installed, measured and removed, and NSH (TS) and One were signed
  with Exact's unused id. DartNative's profile build asks for local-network access on launch; in the first run that
  prompt swallowed the taps, so its rows are excluded and the tests now accept it. Screenshots stay out of git: they
  can catch notifications.
  *Correction, 26 December 2026:* "DartNative's profile build" here is the v2 build described under the emulator
  results above; v3 uses DartNative release builds on the iPhone as on Android.
