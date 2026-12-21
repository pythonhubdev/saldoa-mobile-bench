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
