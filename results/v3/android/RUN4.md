# Android run 4 (26 December 2026): iQOO Z6 Pro, touchplay input

**A different phone and a different input path from runs 1–3.** Phone: iQOO Z6 Pro (I2126), Snapdragon 778G, Android 14
(Funtouch OS 14), 90 Hz fixed, Visual enhancement off, display density 352 (the same tap coordinates as the Mi).
Input: `touchplay`, a virtual touchscreen (Linux uinput) that the system reads as a real touchscreen; taps are held 40 ms
and swipes report a position every 4 ms. The same input reaches all 11 apps. Frame times come from FrameTimeline
display frames: this phone does not record SurfaceFlinger layer frames. One refresh, and so the tie threshold, is
11.1 ms (8.3 ms on the Mi). Method changes and why: METHODOLOGY-v3.md, amendment and notes of 26 December. Versions:
`../VERSIONS.md` (all latest as of 26 December; One 3.25.1 with the 1 px seam fix).

Protocol as in run 3: warm-ups, then 6 main rounds in shuffled order (11:00–14:54 IST), then the drag block with Pointer
location on (14:55–15:31). 275 runs: none failed, none repeated, no crashes, no cooling waits (thermal status 0;
battery 31–37 °C). Then test 2 was measured again as its own block of 6 shuffled rounds (16:15–16:27, below).
Full tables: [iqooz6pro-v3-run4-report-droplost.md](iqooz6pro-v3-run4-report-droplost.md) (headline) and
[iqooz6pro-v3-run4-report.md](iqooz6pro-v3-run4-report.md) (lost flings included).

## Ranking (post-hoc, same method as runs 2 and 3)

| App | Average place | Place range (drop one test) | 1 Cold start | 2 First tap | 3 Screen change | 4 Tap | 5 Blank rows | 6 Late frames | 7 Drag lag | 8 Memory |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| NSH (Rust) | 2.34 | 1–1 | 1.0 | 3.0 | 4.0 | 2.8 | 1.0 | 3.0 | 3.0 | 1.0 |
| NSH (TS) | 2.47 | 2–2 | 2.0 | 4.0 | 2.5 | 3.2 | 1.0 | 2.0 | 3.0 | 2.0 |
| Rune | 3.23 | 3–4 | 2.0 | 8.0 | 1.5 | 1.0 | 1.0 | 7.8 | 1.0 | 3.5 |
| Flutter | 3.30 | 3–4 | 8.0 | 8.0 | 1.0 | 1.0 | 1.0 | 3.4 | 1.0 | 3.0 |
| NitroUI | 4.25 | 5–8 | 7.0 | 8.0 | 2.5 | 3.0 | 1.0 | 2.0 | 3.0 | 7.5 |
| RN + Loom | 4.38 | 5–7 | 4.0 | 1.0 | 9.0 | 4.0 | 7.0 | 1.0 | 3.0 | 6.0 |
| DartNative | 4.81 | 6–8 | 11.0 | 4.0 | 4.0 | 1.8 | 8.8 | 2.0 | 3.0 | 4.0 |
| One | 4.89 | 6–8 | 4.0 | 8.0 | 2.5 | 3.2 | 8.0 | 1.4 | 3.0 | 9.0 |
| React Native | 5.78 | 9–10 | 4.0 | 4.0 | 8.5 | 8.8 | 7.0 | 1.0 | 3.0 | 10.0 |
| Whisker | 6.62 | 9–10 | 8.0 | 1.0 | 10.5 | 8.0 | 5.5 | 10.0 | 3.0 | 7.0 |
| Lynx | 8.09 | 11–11 | 10.0 | 4.0 | 6.5 | 10.2 | 1.0 | 11.0 | 11.0 | 11.0 |

Groups (overlapping place ranges chain): **1.** NSH (Rust). **2.** NSH (TS). **3.** Rune, Flutter. **4.** NitroUI,
RN + Loom, DartNative, One. **5.** React Native, Whisker. **6.** Lynx.

The headline leaves out the flings an app did not act on (below). With them included the ranking is identical: every
average place and range is the same, because Lynx is last on late frames either way (27.4 % against 27.2 % of
refreshes late at 3,000 dp/s) and has no blank rows either way.

## Side by side with Mi run 3 (different phone, refresh rate and input: compare orders, not milliseconds)

| App | Run 4, iQOO (average place) | Run 3, Mi 11X Pro (average place) |
| --- | --- | --- |
| NSH (Rust) | 2.34 (1st) | 2.37 (1st) |
| NSH (TS) | 2.47 (2nd) | 2.74 (3rd) |
| Rune | 3.23 (3rd) | 3.41 (4th) |
| Flutter | 3.30 (4th) | 2.49 (2nd) |
| NitroUI | 4.25 (5th) | 4.47 (5th) |
| RN + Loom | 4.38 (6th) | 4.50 (6th) |
| DartNative | 4.81 (7th) | 5.52 (7th) |
| One | 4.89 (8th) | 6.22 (9th) |
| React Native | 5.78 (9th) | 6.75 (10th) |
| Whisker | 6.62 (10th) | 5.83 (8th) |
| Lynx | 8.09 (11th) | 7.56 (11th) |

The same four lead and Lynx is last on both phones. On the iQOO, Flutter is 8th on cold start (the video shows
Welcome 720 ms after Android's startup start, against 503–548 ms for the NSH apps and Rune) and 8th on first tap;
Whisker is 10th or 11th on screen change and late frames. One rises from 9th to 8th even though its burst of
5 flings now shows blank rows at the bottom of the list for 56 % of the burst (0 % on the Mi; checked on the video:
a real unrendered band, not the old seam).

## What changed in the method for this run

- **Cold start** is read from the recorded runs' video: launch command to the first frame where Welcome is drawn.
  FrameTimeline's display frames also contain the launcher's launch animation, so the trace cannot show the app's own
  first frame. Welcome-complete, Android's "Displayed" time and the marker value are in the report, not ranked.
- **Test 2 (first working tap) was measured again.** Its Log in taps start before the launch; in the main run they
  landed on the home screen, where Log in's position is the camera icon. The camera opened in 65 of 66 runs (in 9 the
  app never came to the front). All 66 are left out. Test 2 was measured again after the drag block as its own
  block of 6 shuffled rounds, with a plain black screen in front before each launch (`in.saldoa.bench.keepawake`: one
  black activity that keeps the screen on; no service, no accessibility service, no permissions; the same screen
  as on the Mi). No camera started in any re-measured run. One run (Whisker, round 3) lost its log markers and was
  measured once more. Every other test is unaffected: their taps come after the app is open.
- **Gesture matching:** each scripted step is matched to the trace's input by time and duration, so a stroke whose
  delivery stalls is still one gesture (Lynx, below).

## Why run 4's cold start reads about 3x the Mi's

The Mi's cold start (run 3: 188–291 ms) is measured in the timed runs from Android's startup start to the app's first
frame. Run 4's is measured on the recorded runs' video, to Welcome drawn on screen: 790–1,050 ms from the launch
command, or 503–764 ms (the ranked value) once adb's launch time is taken off. Per app, medians of the 6 recorded runs (ms):

| App | Launch command → Android startup start | Android startup → "Displayed" | Displayed → Welcome drawn (video) | Video total |
| --- | --- | --- | --- | --- |
| NSH (Rust) | 278 | 392 | 117 | 790 |
| NSH (TS) | 281 | 377 | 164 | 820 |
| Rune | 284 | 433 | 116 | 828 |
| React Native | 284 | 417 | 198 | 900 |
| One | 287 | 427 | 203 | 914 |
| RN + Loom | 288 | 441 | 198 | 928 |
| NitroUI | 283 | 462 | 215 | 953 |
| Whisker | 278 | 418 | 327 | 1,006 |
| Flutter | 288 | 521 | 204 | 1,008 |
| Lynx | 281 | 568 | 178 | 1,024 |
| DartNative | 285 | 477 | 291 | 1,050 |

- **About 280 ms** (the same for every app) is adb starting the launch (`monkey`) before Android's startup begins. It
  does not change the order.
- **Android's startup is slower while the screen is being recorded:** 377–568 ms here against 289–416 ms in the timed
  runs, which record nothing (report, "Displayed" table).
- **The window-open animation is inside the video number:** the window grows from the icon and shows a blank
  starting window before the app's first frame replaces it. "Displayed" ends at the app's first frame; Welcome then
  appears on screen 116–327 ms later.
- **Order:** the video order follows Android's startup time, except Whisker and DartNative. Their "Displayed" is
  early (Whisker's is first in the timed runs), but their content reaches the screen 290–330 ms later, against
  120–215 ms for the others.

So run 4's cold-start milliseconds are not comparable with the Mi's; the order within run 4 is.

The ranked cold start counts from Android's startup start (adb's launch time, measured per run, is subtracted) to
Welcome on screen, because that is what a person sees and what the pre-registered "cold start to content" asks for;
Android's "Displayed" ends at the app's first frame, before the window-open hand-off puts it on screen.

**Sensitivity: cold start from "Displayed" in the timed (unrecorded) runs instead.** The top two become tied (NSH (Rust)
and NSH (TS), 2.34 each), Flutter moves ahead of Rune (3rd and 4th), DartNative moves from 7th to 6th and Whisker
from 10th to 9th (Whisker is 1st on "Displayed", DartNative 7th). The groups widen: Flutter through React Native
(3rd–10th) form one group, the NSH apps the first, Lynx is last either way.

## Findings outside the ranking

### Flings the app did not act on

Rule for all apps: the list moved for under 100 ms (timed runs, trace) or under 400 dp (recorded runs, video); the
stroke itself is 455 dp.

| App | Test | Timed runs | Recorded runs |
| --- | --- | --- | --- |
| Lynx | Fling ~3,000 dp/s | 6 of 24 | 6 of 24 |
| Lynx | Burst of 5 flings | 0 of 30 | 1 of 30 |
| Every other app | all flings | 0 | 0 |

Every Lynx run ignores the second 3,000 dp/s swipe, which comes about 1.2 s after the first fling settles. Mi run 3
shows the same: in all 6 timed runs (and the warm-up) that swipe produced no motion; there the strokes were scripted
through the bench's gesture helper (`tools/gesture`). On the iQOO the same happens with plain `adb shell input swipe`:
in a side check of 20 swipes alternating adb and the virtual touchscreen, Lynx missed 3 from each, at the same moments.
So this is a Lynx issue, not an input-tool quirk. Draft issue (not filed):
`../../../docs/drafts/lynx-android-input-stall-after-fling.md`.

### Touch-down delay (not pre-registered)

Time from a touch's event time to the app's main thread starting `deliverInputEvent` for it, over every tap, fling
and drag of the timed runs (ms):

| App | iQOO median | iQOO P95 | iQOO max | Over 100 ms (iQOO) | Over 100 ms (Mi run 3) |
| --- | --- | --- | --- | --- | --- |
| DartNative | 3.7 | 5.6 | 8.5 | 0 | 0 |
| Flutter | 3.6 | 5.4 | 9.7 | 0 | 0 |
| RN + Loom | 3.2 | 5.7 | 12.3 | 0 | 0 |
| Lynx | 3.7 | 178.3 | 458.4 | 26 | 16 |
| NitroUI | 3.5 | 5.1 | 8.8 | 0 | 0 |
| NSH (TS) | 3.6 | 5.2 | 8.0 | 0 | 0 |
| NSH (Rust) | 3.5 | 5.3 | 9.7 | 0 | 0 |
| One | 3.6 | 6.0 | 12.8 | 0 | 0 |
| React Native | 3.1 | 5.6 | 11.0 | 0 | 0 |
| Rune | 3.4 | 5.3 | 10.1 | 0 | 0 |
| Whisker | 3.7 | 9.9 | 17.7 | 0 | 0 |

Lynx's long delays fall on the filter-chip taps on Activity (each chip re-filters the 11,700-row list) and, on the
iQOO, on the ignored second 3,000 dp/s swipe (about 230 ms in 5 of 6 runs). On the Mi, that swipe's touch-down arrived
in 2–6 ms and was still ignored, so the delay goes with the problem on one phone but does not cause it.
Data: `raw/iqooz6pro-v3-run4-downdelay.json`, `raw/mi11xpro-v3-run3-downdelay.json`
(`tools/v3/downdelay_android.py`).

## Not measured in this run

- Buffer queue-to-present (the drag cross-check column): this phone records no SurfaceFlinger layer frames.
- Per-sensor temperatures: Funtouch OS exposes thermal status only.
