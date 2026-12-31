# Methodology v3 (Android), 20 December 2026

Written on 20 December 2026, before the first v3 run. The repeat rule and the cold-start end point were added on
21 December, before the second run (see the amendment at the end), and the wording was edited when the results were
published. Anything done differently from this method is listed under "Method notes and caveats" in
`results/v3/android/README.md`, with the reason.

Device: Xiaomi Mi 11X Pro (Snapdragon 870, HyperOS, Android 14), 1080 x 2400, 120 Hz, display density override 352
(2.2 px per dp), as in v2. Host: the same Mac, idle except for the harness while measuring.

## What changed from v2, and why

| v2 | v3 | Why |
| --- | --- | --- |
| CPU per tap / per fling | **Dropped** | CPU is energy, not what a person sees. A framework whose gesture handling is not the platform's own can do less work per tap and still feel different; a list that skips rows does less work and looks better. |
| Tap = first frame after the event | **Two numbers per tap, from finger lift**: first frame that shows the change, and the last change before 250 ms of stillness | A first frame can be partial (a pressed state, or a list that fills in over several frames). The second number catches work pushed to later frames. |
| Frames only from present intervals | Same, plus **blank rows from video** | Frame timing cannot see a list that presents on time but shows empty space. Only pixels can. |
| Median frame time, fps, input-to-queue split, composite score | **Dropped** | A median hides the frames a person notices; fps is a median in disguise; the queue split depends on each framework's threading; a composite score is an opinion about weights. |
| FlatList (`windowSize={2}`) in React Native and Loom | Legend List 3.10.0 | Requested; it is the list those apps would ship with. |
| 9 frameworks | 11: Flutter, DartNative, React Native, React Native + Loom, Lynx (new), NSH (TS), NSH (Rust), NitroUI, One, Whisker, Rune (new) | Exact and native Kotlin are not included this round. |

## Builds

Each framework at its latest stable release (or newest commit where there are none) on 20 Dec 2026; release builds,
arm64-v8a; each framework's own performance / optimisation guidance applied, listed per app with its source. Every app
is compiled with `cmd package compile -m speed -f` before measuring. Versions, deviations from SPEC2 and the guidance
applied are listed in the results README.

**Sentinel (bench-only build rule):** the Activity list's own background is `#FF00FF`, a colour the design never uses.
Every list item (rows, day headers, summary, review card, padding) paints its full width with its normal opaque colour,
so a fully drawn list shows no magenta. Each app is checked on a screenshot at rest: **0 sentinel pixels** in the list.
Any magenta seen while scrolling is therefore a part of the list the framework had not drawn yet.

## Input

Every tap and swipe is scripted through the bench's gesture helper (`tools/gesture`), exactly as in v2.

All swipes are straight lines at constant speed. Fling strokes are calibrated once from the stroke itself
(length / duration, in dp per second; a framework-independent quantity) to about **3,000, 8,000 and 15,000 dp/s**,
then fixed for every app. Each run reports the distance the list moved and the peak speed it reached (from video).

## Protocol

- Refresh rate 120 Hz; fixed brightness (`cmd display set-brightness`; adaptive brightness noted if it cannot be
  turned off); airplane mode and Do Not Disturb on (both settable from adb on this phone).
- Before each app: thermal status must be 0 (`dumpsys thermalservice`); otherwise wait (cool down) and log the wait.
  Battery level and temperature are logged with every row.
- One discarded warm-up run per app, then **6 rounds**; the app order is **shuffled** each round (seeded, the seed is
  in the raw data). Every run is a cold start (`am force-stop`, launched from a black keep-awake activity).
- Between runs the keep-awake activity holds the screen on (adb cannot keep it on here).
- **Timed runs and recorded runs are separate**: screen recording costs GPU and encoder time, so frame timing comes
  only from runs without recording, and pixels only from recorded runs.

Each app, each round:

1. **Timed run** (Perfetto: SurfaceFlinger frames + FrameTimeline + input/view atrace + startup; no recording).
   Cold start → 3 s → Log in → Home: eye toggle × 20 (900 ms apart) → Activity tab → filter chips × 20 (All, Money out,
   Money in, To review, cycling; 900 ms apart; ends on All) → flings: 4 at each speed (alternating down/up), each followed
   by 2.5 s of rest → a burst of 5 quick flings (8,000 dp/s, 250 ms apart) → 4 slow drags (1,000 px over 1.5 s).
   Then a separate **memory segment**: 5 flings while sampling PSS (`dumpsys meminfo`), then PSS 10 s after the last
   fling. Memory sampling is not inside any segment used for frame metrics.
2. **First-working-tap run** (Perfetto): cold start; from the launch, Log in is tapped every 50 ms until Home appears.
3. **Recorded run** (Perfetto + `screenrecord`, 1080 x 2400): cold start, Log in, eye × 10, Activity, chips × 8,
   then the same fling scenarios as the timed run.
4. **Drag-lag block** (separate pass over all apps, pointer location on): cold start, Log in, Activity, 6 slow drags at
   constant speed (1,000 px over 1.5 s), recorded.

## Metrics (all lower is better)

1. **Cold start to content (Welcome).** From Perfetto's startup start (`android_startups.ts`: the launch as seen by
   the system, which includes the process fork) to the first presented app frame at or after `welcome_ready`.
   Cross-check: in the recorded run, the frame where Welcome's content first appears.
2. **Cold start to first working tap.** Same origin; to the first presented frame at or after `home_ready`, with
   Log in tapped every 50 ms from the launch.
3. **Screen change.** From the finger LIFT of the tap to the first presented frame of complete Home (Log in) and of
   complete Activity (first open), i.e. the first frame at or after the screen's marker.
4. **Tap to response**, per interaction, never pooled: Home eye toggle; Activity filter chip. From finger LIFT to
   (a) the first presented frame showing the change, and (b) the last change before 250 ms of stillness.
   (a) is read from the timed run's present times (first app frame after the app received the lift) and checked against
   video; (b) only from recorded runs. P50, P95, P99 over all taps of all rounds; the per-round medians give the spread.
5. **Blank rows** (recorded runs only). Per video frame, the share of the list area that is sentinel magenta
   (a pixel is sentinel when R > 190, G < 90, B > 190, robust to video compression; a pixel line counts when at least
   half of it is sentinel). Reported per scenario: **share of scrolling time with any blank** (a frame counts when at
   least 4 px lines are blank), **worst frame in rows** (blank lines / 143 px, the row height), and **blank row-ms per
   second** of scrolling (blank area integrated over time, in rows × ms, per second).
6. **Late frames**, from SurfaceFlinger present-fence times of the app's layers (window and any SurfaceView), during
   each motion (from the gesture's first event until the screen is still for 250 ms): **share of refreshes late**
   (an interval of n refreshes misses n − 1), **longest stall**, **hitch time** (sum of interval − 8.33 ms over
   intervals longer than 1.5 refreshes, per second of motion), and **P95 / P99 frame interval**. FrameTimeline's jank
   classification is reported only as a cross-check (it does not cover SurfaceView).
7. **Drag lag** (drag-lag block). Developer options › Pointer location draws the finger's position into the same
   frames. Per frame, the vertical gap between the pointer's line and a tracked point of the list content (measured
   by frame-to-frame shift of the list), divided by the drag speed, in ms; the median over the steady part of each drag
   (after the first 200 ms). This includes how each framework handles touch slop; that is part of what a finger feels.
   Cross-check: SurfaceFlinger queue-to-present time of the app's buffers during drags (buffer stuffing shows as
   buffers waiting more than one refresh).
8. **Memory.** PSS peak during the memory segment's flings, and PSS 10 s after the last fling.

**Dropped, not measured:** CPU per tap or fling, median frame time, fps, input-to-queue split, composite score.

## Statistics and the tie rule

Medians with IQR across rounds, and the raw samples in `results/v3/android/raw/*.jsonl`. Two apps **tie** on a metric
when the gap between their medians is under one refresh (8.3 ms) for time metrics, or when it lies inside the
run-to-run spread (their per-round IQRs overlap). Tables mark ties; no ranking is made inside a tie.

## Tool checks before the first run

- Does `screenrecord` capture every refresh at 120 Hz? (Record a fling; frame intervals of the video must be ~8.3 ms.)
- Does Pointer location draw for the scripted input?
If either fails, the affected metric is reported as not measured (or measured with the limitation stated), not
silently changed.

## Amendment, 21 December 2026 (before the second full Android run; no data from that run exists yet)

**Repeat rule.** Straight after each timed or recorded run, the runner counts the gestures the analyser will find in
the run's trace. If any are missing, or the run failed, the run is repeated at once, in the same place in the round,
for any app, up to 2 times. Every attempt is kept (renamed `<run>-attempt<k>`) and listed in the results; tables use
the last attempt. If the third attempt also fails, that run is reported as lost, as before.

**Cold start end point.** Cold start ends at the app's first presented frame after the startup begins (it was: the first
frame at or after `welcome_ready`). Two apps log that marker after Welcome is already on screen; see
`results/v3/android/README.md`, "Rechecks on 21 December 2026". The marker-based value is still reported.

## Amendment, 26 December 2026, 11:00 IST (Android run 4, new phone; written before any run-4 data)

Run 4 is a new baseline on a different phone. Its results are never mixed into the same tables as the Mi 11X Pro
runs (1–3), which stay a separate, earlier set.

**Device.** iQOO Z6 Pro (I2126): Snapdragon 778G, Android 14, Funtouch OS 14 (PD2193F_EX_A_14.2.12.0). Panel 1080 x 2404,
90 Hz at most. Display density override **352**, the Mi's, so the layout is the same width in dp (490.9 dp) and the same
tap points and stroke lengths apply; the extra 4 px of height is below the content. Screen refresh rate is set to the
fixed 90 Hz mode in Settings (its default "Smart Switch" ran every bench app at 60 Hz) and locked from adb
(`min_refresh_rate` = `peak_refresh_rate` = 90); Visual enhancement off; adaptive brightness off; stay awake while
charging on; Do Not Disturb and airplane mode on (set by the runner, as before). All 11 apps were checked on this phone at
rest on Welcome, Home and Activity, and at three scroll positions in Activity: **0 sentinel pixels** in every app.

**Input.** No helper app is installed or used, and no accessibility service is on. Taps and swipes come from
`tools/touchplay`: a virtual touchscreen (Linux uinput) driven over adb, which Android reads like any touchscreen. Taps
are held 40 ms; swipes are straight lines at constant speed with a position every 4 ms; all timing runs on the phone.
`adb shell input` was tried first and dropped: each call takes ~57 ms on this phone (so the first-working-tap test could
not tap every 50 ms), and its swipes, which send their moves without pacing, did not start a fling in the Lynx app.
With touchplay, first-working-tap taps are every 50 ms (a 40 ms tap + 10 ms) as specified. Runs start from the home
screen (the phone keeps the screen on while charging); the keep-awake activity is not used.

**Refresh, frame budget and ties.** One refresh is **11.1 ms** (90 Hz). It replaces 8.33 ms everywhere: late
refreshes, hitch time (intervals over 1.5 refreshes), and the tie rule (medians under one refresh, 11.1 ms, apart for
time metrics). `REFRESH_HZ=90` in the analysis and report.

**Flings.** The strokes are unchanged in px and therefore in dp/s (same density): ~3,000, 8,000 and 15,000 dp/s.

**Frame times come from FrameTimeline's display frames.** This phone's SurfaceFlinger registers the per-layer frame
data source (`android.surfaceflinger.frame`) but writes nothing to it, so per-layer present fences are not available.
Present times are taken from FrameTimeline's display frames instead (one per screen update, ending when it is
presented). During a measured segment only the app moves (Pointer location is off in timed runs), so these are the
app's presents, for every rendering path, including SurfaceView apps (Flutter, Rune) that have no FrameTimeline surface
frames of their own. Checked before the run against screen recordings of two flings in each of the 11 apps: present
intervals and video frame intervals agree (median 11.1 ms in every app that keeps up; Lynx and Whisker stutter by the
same amount in both). Queue-to-present (buffer stuffing) needs per-layer data and is **not measured** in run 4.

**Tool checks.** `screenrecord` keeps up at 90 Hz (video frame interval median 11.1 ms during flings). Pointer location
draws the touchplay touches. Perfetto FrameTimeline, input and startup data are available. The thermal service reports
its status (used by the thermal gate); per-sensor temperatures are not exposed, so battery temperature is logged, as
before.

**One.** One's list left a 1 px seam of list background below section headers and the summary at rest (52 dp and 62 dp
are not whole pixels at 2.2 px/dp). The same seam is in the Mi run-3 videos. Our One port now paints that pixel (a 1 px
hard shadow in the item's own colour); see `apps/one/README.md`. Everything else in the protocol, metrics and repeat
rule is unchanged.

**Addendum, 26 December 2026, 10:55 IST (analysis only; written during the warm-up, before any measured round and
before any run-4 analysis).** Display frames also include the launcher's launch animation, so in run 4 "the app's first
presented frame" cannot be read from the trace. Run 4's **cold start** is read from the recorded runs' video: launch
command (synced to the trace) to the first video frame that shows the Welcome screen as on its reference screenshot.
Android's own startup end (Perfetto `android_startups`, the "Displayed" time) is reported beside it. The marker-based
value is reported as before. All other trace metrics are measured inside motion segments after Welcome, where only the
app moves.

**Restart, 26 December 2026.** Run 4 was stopped during the warm-up at 10:51 IST (no measured round had started) while
the input method was decided; touchplay for all 11 apps was confirmed, and the run was restarted unchanged with a fresh
warm-up. The stopped warm-up is kept apart as `iqooz6pro-v3-run4-stopped-1051` and is not used.

**Analysis note, 26 December 2026, 11:20 IST (before any run-4 analysis).** Gestures are found in the trace as input
events grouped by gaps of over 150 ms. In run 4's first Lynx timed run, Lynx's UI thread took no input for about 160 ms
during one fling, so that stroke showed up as two groups and every later gesture in the run would be matched to the
wrong step. Run 4's analysis matches each scripted step to the trace's input events by time and duration (the schedule
is fixed), so a stroke whose delivery is interrupted is still one gesture; the stall itself stays in the frame metrics.
The repeat rule is unchanged (it only repeats runs with gestures missing).

**Analysis note, 26 December 2026, 16:30 IST (cold start from video; written after the run, during analysis).** The
addendum of 10:55 asks for the first video frame that shows Welcome "as on its reference screenshot". Welcome fades in
over about 100–450 ms (by app), so matching the settled screenshot would time the fade, not the start. Run 4's cold
start is therefore the first frame where Welcome is drawn: the screen is Welcome's background apart from Welcome's
ink (the reference screenshot's pixels that differ from the background by over 30 grey levels), and the median ink
pixel is at least 10 % of the way from background to its reference value. The time to Welcome complete (98 % of the
ink in place and staying), Android's "Displayed" time and the marker-based value are reported beside it and not ranked.

**Re-measure of test 2 (first working tap), 26 December 2026, 16:15 IST.** In run 4 the Log in taps of the
first-working-tap runs, which start before the launch, landed on the home screen, where Log in's position is the
camera icon: the camera opened in 65 of 66 runs, and in 9 the app never came to the front. (On the Mi these taps
landed on a black screen.) The 66 runs are left out and test 2 was measured again as a separate block of 6 shuffled
rounds after the main run and the drag block (`iqooz6pro-v3-run4-ftredo`, same phone, settings and input), with a
black screen in front before each launch: `in.saldoa.bench.keepawake`, a minimal app with one black activity that
keeps the screen on (no service, no accessibility service, no permissions; the same screen as on the Mi). Every other
test is unaffected: their taps come after the app is open.

**Flings the app did not act on (analysis, 26 December 2026).** In every run 4 Lynx timed and recorded run, the
second 3,000 dp/s fling barely moved the list (under 100 ms of motion, under 400 dp; the stroke is 455 dp), and the
same happens on the Mi in run 3. Such a fling yields almost no frames, so it would make a list look smoother. Run 4's
headline tables leave these flings out of the blank-row and late-frame metrics, under one rule for all apps; the
count of flings not acted on is reported as a finding, and the tables with them included are kept beside
(`iqooz6pro-v3-run4-report.md`). Touch-down delay (touch event time to the app's `deliverInputEvent`) is reported as
an observation, outside the ranking.

## Amendment, 26 December 2026, 18:30 IST (Android run 5; written before any run-5 data)

Run 5 is a **replicate of run 4** on the same phone (iQOO Z6 Pro), with the same settings (90 Hz fixed, Visual
enhancement off, density 352, no accessibility service, airplane mode and Do Not Disturb on), the same input
(touchplay, a virtual touchscreen driven over USB debugging, for all 11 apps), the same protocol (warm-up, 6 shuffled
rounds, then the drag block), the same repeat rule and the same analysis as run 4 (cold start from Android's startup
start to Welcome drawn on screen, from video; the rule for flings the app did not act on; the Displayed sensitivity).
Only these change:

- **Versions.** Each framework was checked for a newer release on 26 December, 18:15 IST. Changed: **One 3.25.1 →
  3.26.1**, **NSH 0.11.0 → 0.11.1** (TS and Rust apps), **Loom `main` 0d81600 → 9dd4047**. Everything else had no newer
  release (`results/v3/VERSIONS.md`). Only these four APKs were rebuilt; the other seven are run 4's builds.
- **Order.** A new shuffle seed, 20261226 (run 4: 20261220).
- **Test 2 (first working tap)** is measured in the main rounds, with the fix from run 4's re-measure built into the
  harness from the start: before each first-working-tap launch the black keep-awake screen is in front, so the taps
  sent before the launch land on it, not on the home screen. Every other run starts from the home screen, as in run 4.
- **One's app includes the One team's PR #2** (natew; merged 26 December, 18:45 IST, before any run-5 data): whole-number
  item keys, `itemType` by row kind, precomputed row styles, a flatter Activity row, Home page dots through
  `one/values`, and two data shortcuts the other apps do not use (a per-transaction filter bitmask; header text made
  when the header is drawn). One's seam fix is kept. Details in `apps/one/README.md`. One's change from run 4 to run 5
  is therefore the version update and PR #2 together.

Run 5 is reported on its own (`RUN5.md`) and compared with run 4 by order and tie groups. A change in place is put down
to a version update only for the four apps that changed (for One: the version and PR #2); for the other seven any change is run-to-run spread.

## Amendment, 26 December 2026, 19:45 IST (Android run 5 restarted; the first attempt was stopped and discarded)

The first run 5 attempt (started 19:14 IST) was stopped at 19:31 IST during round 0, at the person's request, and all
its data was deleted unread. Run 5 restarts from the start with the same builds, seed and protocol as the amendment
above, with two additions written before any data of the restarted run:

- **Cold start is two tests.** "Cold start to first frame": Android's own "Displayed" time (Perfetto
  android_startups), from the timed runs, which have no screen recording. "Cold start to content": the first frame
  where Welcome is drawn over its background, from the recorded runs' video, as in run 4. Both are reported and shown
  on the cards for every app. Ranking (the person's decision, 26 December 2026, 19:36 IST): only "cold start to
  content" is ranked, as in run 4; "cold start to first frame" is shown on every card and in `RUN5.md` but not
  ranked. The ranking stays the same 8 tests with equal weights, so runs 4 and 5 compare directly. The filter chip
  test is unchanged: first frame and settled are both reported, and settled is ranked.
- **Filter chip, complete content.** Each chip tap also reports whether it ended on complete content (no list line
  showing the magenta sentinel on the last frame before the next gesture). DartNative's list leaves rows undrawn on
  each return to "All" (a DartNative bug in licensed builds; draft issue in `docs/drafts/`); its chip values carry
  that note, and the ranking is shown both with its measured value and with DartNative placed last on that test.

Separately, and not part of run 5's results, DartNative's own Saldoa protocol (their `benchmarks/saldoa`: this
repository's v2 app and `tools/bench2_android.py` at 9c296c3, 6 rounds, report with `--hz 90`) is run on the same
phone with run 5's builds of all 11 apps, and reported in `results/v3/android/dn-protocol/`.

**Analysis note, 27 December 2026 (Android run 5; written after the data, so none of it is pre-registered).**

- **DartNative's own protocol was not run.** Before run 5 restarted, the person decided not to run it (26 December,
  19:42 IST), so `results/v3/android/dn-protocol/` does not exist. The paragraph above stays as written, and this note
  records that it was not carried out.
- **Test 4's ranking.** The amendment above says "settled is ranked". As in runs 2–4, test 4's place is the average
  of its four tables: eye first frame, eye settled, chip first frame and chip settled. That is the same ranking as
  run 4. DartNative's readings both ways use all four tables.
- **Lost log markers.** In 7 of 264 runs (3 timed, 4 first-working-tap), the app's marker lines did not reach the log.
  The values that need markers are missing for those runs (n = 5 for that app), as for One in run 4's main run. The
  runs were not repeated: the repeat rule covers missing gestures, and every gesture was present.
- **Drag block.** In the drag videos, Pointer location's yellow is ignored during the first 3 s (the launch, before any
  gesture). During DartNative's window-open animation the home screen's yellow icons sit in the drag column for over
  0.5 s, which counted as an extra pointer segment (runs 4 and 5). No drag lag value changes.

## Amendment, 31 December 2026, 21:50 IST (Android run 6; written before any run-6 data)

Run 6 uses run 5's protocol on the same phone (iQOO Z6 Pro) with the same settings: 90 Hz fixed, Visual enhancement
off, density 352, no accessibility service, airplane mode and Do Not Disturb on, touchplay input for all 11 apps,
warm-up, 6 shuffled rounds, then the drag block. The repeat rule, the analysis, the 8 equally weighted tests, the tie
rule, and DartNative's chip results shown both ways are also run 5's. Script: `tools/v3/run6_android.sh`; data:
`iqooz6pro-v3-run6*`. Only these change:

- **Versions.** Every framework was checked for a newer release on 31 December. Changed: **One 3.26.1 → 3.30.2**,
  **NSH 0.11.1 → 0.12.0** (TS and Rust apps), **Rune dev fe9b5cf → 61abf8e**, **Loom `main` 9dd4047 → f335db2**.
  Details: `results/v3/VERSIONS.md`.
- **All 11 APKs are built again.** Run 5's APKs no longer exist in the original folder. For the seven frameworks with no
  new version (Flutter, DartNative, React Native, Lynx, NitroUI, Whisker and their app code) the sources and versions
  are run 5's, but the files are new builds. Their transitive packages can differ where a lock file moved
  (React Native and NitroUI; see VERSIONS.md).
- **Order.** A new shuffle seed, 20261231 (run 5: 20261226).

A change in place from run 5 is put down to a version update only for the five apps that changed (One, NSH TS, NSH Rust,
Rune, RN + Loom), and only when it is larger than the spread seen in the other apps. The harness, the app code and the
measures are unchanged. Analysis notes for run 5 (lost log markers, test 4's four tables, pointer yellow in the drag
videos) apply to run 6 from the start.
