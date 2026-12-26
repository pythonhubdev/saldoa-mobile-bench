# Draft issue (not filed): Android VirtualList shows a blank band at the bottom during quick repeated flings

**One** 3.25.1 (`one build --target android`, release, arm64-v8a). Seen on an iQOO Z6 Pro (Android 14, Funtouch OS
14, display fixed at 90 Hz). Also present, smaller, with One 3.19.0 on the same phone. Not seen on a Mi 11X Pro
(HyperOS, Android 14, 120 Hz) with One 3.19.0.

## What happens

On a `UI.VirtualList` of about 10,000 rows, a quick series of flings in the same direction leaves the bottom of the
viewport unrendered for most of the series: a band usually about 1.3–2 rows tall (85–130 dp) where no row is drawn and the
list's own background shows through. The first fling of the series is clean; from the second fling on, the band is
there for most of each fling.

- **Expected:** rows are drawn across the whole viewport on every frame, as they are for single flings.
- **Actual:** from the second stroke on, the bottom 1–4 rows' worth of the viewport is empty for most of the fling.

Single flings at about 3,000, 8,000 and 15,000 dp/s on the same phone and build are almost clean (any blank in
0–3 % of the motion time, at most 0.8–1.1 rows, a frame or two at a time).

## Gesture

Five strokes, each 1,000 px (455 dp) upwards in 57 ms (about 8,000 dp/s), 250 ms between the end of one stroke and the
start of the next. The strokes come from a virtual touchscreen (Linux uinput) that reports a position every 4 ms, like
a finger. Every fling starts from the top of the list. Each stroke moves the list about 2,100 dp, and the list coasts
about 7,000 dp after the last one.

## Numbers

Share of each fling's motion time with blank rows on screen, per stroke of the series (median of the runs). The
headline is the mean over the 5 strokes.

| Build, phone | Runs | Stroke 1 | 2 | 3 | 4 | 5 (and coast) | Mean | Largest band |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3.25.1, iQOO (benchmark run 4) | 6 | 0 % | 61 % | 98 % | 97 % | 25 % | **56 %** | 1.4–2.3 rows |
| 3.25.1, iQOO (check, same build) | 3 | 0 % | 66 % | 97 % | 93 % | 23 % | **56 %** | 1.5–3.8 rows |
| 3.25.1 without `itemType`, iQOO | 3 | 0 % | 62 % | 97 % | 92 % | 25 % | **56 %** | 1.4–3.0 rows |
| 3.25.1 without the seam shadow, iQOO | 3 | 0 % | 59 % | 95 % | 96 % | 24 % | **54 %** | 1.4–1.9 rows |
| 3.19.0, iQOO | 3 | 0 % | 8 % | 41 % | 54 % | 10 % | **23 %** | 0.8–1.0 rows |
| 3.19.0, Mi 11X Pro (benchmark run 3) | 6 | 0 % | 0 % | 0 % | 0 % | 0 % | **0 %** | none |

So on the iQOO the band is there with 3.19.0 too, but 3.25.1 shows it about twice as often and higher. On the Mi
11X Pro, 3.19.0 showed none. Its strokes there were sent through a different input path and moved the list about
1,700 dp each, against 2,100 dp on the iQOO. We have no 3.25.1 run on that phone.

## Our app's changes are not the cause

Two changes on our side came between the two One versions. We tested each one on its own on the iQOO, building the
same app at 3.25.1 without that change, with 3 runs per build:

- **Row recycling by type** (`itemType`, the 3.21 opt-in): without it, the band looks the same (56 %).
- **A 1 px `boxShadow` on two item types**, to cover a resting seam below fractional-height items: without it, also
  the same (54 %).

The difference between 3.19.0 and 3.25.1 on the same phone therefore comes from One between those versions. One
candidate is 3.23.0's "Android scrolling lists on native views by default". 3.21–3.25 also changed how far ahead rows
are mounted and how flings are stepped. We have not bisected the versions in between.

## Video frames

Screen recordings (`adb shell screenrecord`, 20 Mbit/s); frames cropped below the status bar. The magenta is the
list's `backgroundColor`, used as a sentinel: every row paints its full width, so magenta on screen means nothing is
drawn there.

- `results/v3/android/data/one-burst-frames/iqooz6pro-v3-run4-r0-one-recorded-before--44ms.png`: just before the
  series, fully drawn.
- `…/iqooz6pro-v3-run4-r0-one-recorded-worst-975ms.png`: 3.25.1, stroke 4, a band about 1.3 rows tall above the
  tab bar.
- `…/oneburst-run3-r2-one-recorded-worst-712ms.png`: 3.19.0 on the same phone, stroke 3, the same kind of band.

(The frames are kept out of the repository; attach them when filing. The 3.19.0 build is the one from our earlier
run, without `itemType` or the seam shadow, so faint 1 px seams also show there.)

## Repro

1. Build the bench app (`apps/one`, One 3.25.1): `one build --target android`, then install it.
2. Log in, open the Activity tab, and leave the filter on "All" (about 10,000 rows in day sections).
3. From the top of the list, send five quick upward flings: 1,000 px each in about 57 ms, 250 ms apart. In the bench
   this is `tools/v3/bench3_android.py`'s `BURST` step, sent with `tools/touchplay`.
4. Record the screen and step through it: from the second fling on, the bottom of the list stays empty.

To see it most clearly, set the list's `backgroundColor` to a sentinel colour, as the bench app does.

## Environment

- iQOO Z6 Pro (Snapdragon 778G, SM7325), Android 14, Funtouch OS 14, 90 Hz fixed, density 352 (2.2 px/dp), animations at
  1x, airplane mode, battery 70–80 %, thermal status 0 at the start of every run.
- One 3.25.1 (and 3.19.0 for comparison), React Compiler on, release build.
- Checked 26 December 2026: the benchmark's run 4 (6 runs) and a separate check of 12 runs alternating four builds
  (3.25.1; 3.25.1 without `itemType`; 3.25.1 without the seam shadow; 3.19.0), 3 rounds.
