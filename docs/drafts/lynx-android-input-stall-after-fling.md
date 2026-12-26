# Draft issue (not filed): Android main thread takes no input for about 230 ms shortly after a `<list>` fling, so the next swipe barely moves the list and does not fling

Draft for the Lynx team (github.com/lynx-family/lynx). Written 26 December 2026 from the Saldoa mobile benchmark
(run 4, Android). **Not filed**; it is for review first.

## Summary

On a Lynx 4.3.0 `<list>`, a swipe that starts about 2.6 s after an earlier fling (about 1.2 s after that fling has
come to rest) reaches the app's main thread about 230 ms late. The list then moves only part of the finger's travel
and does not fling. It happens on every run at the same point of our script, and only in Lynx: 10 other frameworks
running the same app, script and input take every swipe within 18 ms.

The input tool does not matter. We first saw this with `adb shell input swipe`, but the same strokes from a virtual
touchscreen (Linux uinput, a position every 4 ms, as from a finger) fail at the same moments. So this is not an adb
quirk.

## Environment

- Lynx Android SDK 4.3.0 (`org.lynxsdk.lynx:lynx`, `lynx-jssdk`, `primjs`), `@lynx-js/react` 0.130.2, `@lynx-js/rspeedy` 0.19.6,
  `@lynx-js/react-rsbuild-plugin` 0.22.10. Release build.
- Phone: iQOO Z6 Pro (I2126), Snapdragon 778G, Android 14 (Funtouch OS 14), 90 Hz fixed, display density set to 352.
- The screen: a vertical `<list>` of about 11,700 `<list-item>`s (transaction rows with date headers), with `reuse-identifier` and
  `estimated-main-axis-size-px` on each item. No touch or scroll handlers on the list, and no gesture or new-gesture
  options. Source: `apps/lynx/js/src/App.tsx` in this repository.

## Steps

1. Open the list screen and wait 3 s.
2. Swipe up the list: 1000 px in 152 ms, x = 540, y 2000 → 1000. The list flings (about 1.3 s of motion).
3. 2.65 s after step 2 began, swipe back: y 1000 → 2000, 152 ms.

With adb: `adb shell input swipe 540 2000 540 1000 152`, then the same with the y values swapped 2.5 s after the first returns.

## Expected

The second swipe drags the list by the finger's travel and flings it, as the first one does (and as it does in the
other 10 frameworks).

## Actual

The second swipe moves the list for about 11 ms (one frame) and it stops: no drag and no fling.

Perfetto (6 runs, same script): the app's main thread gets the swipe's ACTION_DOWN 226 ms after the touch began
(median; range up to 257 ms). The DOWN, a batched MOVE and the UP then arrive together, about 80 ms after the finger
has already lifted. In the 400 ms before the late DOWN, the trace shows no app slice on the main thread (no
`Choreographer#doFrame`, no input) and no other app thread busy apart from a 33 ms concurrent GC. Our trace did not
record scheduler states, so we cannot say whether the main thread was running untraced work or was blocked.

## Evidence

Delay from the touch's event time to the app's `deliverInputEvent` for that DOWN, per swipe of the script (median of
6 runs, ms):

| App | 1st | **2nd** | 3rd | 4th | Max of all 17 swipes |
| --- | --- | --- | --- | --- | --- |
| Lynx 4.3.0 | 2 | **226** | 3 | 4 | 257 |
| 10 other frameworks (Flutter, React Native, One, NitroUI, NativeScript, DartNative, Rune, Whisker…) | 2–4 | 3–5 | 3–4 | 2–4 | 6–18 |

Lynx's later swipes also show smaller delays (median 7–28 ms on 8 of the 17) that the other apps do not.

The same check with two input tools, 20 swipes (1000 px in 57 ms), alternating adb and the virtual touchscreen, 4 s
apart, after a 12 s wait on the screen:

| Tool | List moved (dp) |
| --- | --- |
| `adb shell input swipe … 57` | 108, 2925, **215**, 7355, 4740, 5641, 6447, 6538, **246**, 6471 |
| uinput touchscreen, position every 4 ms | 164, 5027, 175, 4653, 5970, 3390, 3627, 3380, 146, 2451 |

The failed swipes (under 250 dp, no fling) come in pairs, one from each tool, at the same moments. Flutter, on
the same 20 swipes, flung every time (7,183–7,589 dp). In a first pass with 8 different strokes in all 11 apps, adb and
uinput swipes of the same speed flung equally far in each of the other 10 apps; Lynx missed its first two swipes there, one from each tool. Changing the uinput position interval (4, 1 or
0.5 ms) did not change whether Lynx flung.

## What `adb shell input swipe` sends (Android 14), for reference

From AOSP `InputShellCommand.sendSwipe` (android14-release): one DOWN; then MOVEs in a loop with no sleep, each with
the current `SystemClock.uptimeMillis()` (millisecond resolution) and a position interpolated by elapsed time,
injected with `INJECT_INPUT_EVENT_MODE_WAIT_FOR_FINISH`; then UP at the end point. On this phone a 57 ms swipe gave
71–77 MOVEs about 0.8 ms apart. These are unusual compared with a finger, but here they make no difference: the uinput
strokes (paced like a finger) fail the same way.

## Where we looked in the source (not a diagnosis)

`UIList.PrivateRecyclerView` (4.3.0, `platform/android/.../behavior/ui/list/UIList.java`) rewrites the first
ACTION_MOVE into ACTION_DOWN after `consumeGesture(true)`, which would restart RecyclerView's drag and velocity. That
path is gated by `isEnableNewGesture()`, which our list does not turn on, so we do not think it explains this; we did
not trace it at runtime. What we measured is the late delivery to the main thread, which happens before the list sees
the touch at all.

Unrelated small bug in the same file: in `PrivateRecyclerView.fling`, `if (list == null) { super.fling(...); }` has no
`return`, so the next line dereferences `list`.

## Possible cause (inference)

Work on the main thread (or a lock it waits on) roughly 1–1.5 s after a fling settles on a long `<list>`, such as
item recycling, layout or a background-thread diff applied on the UI thread. A main-thread sampling profile or a
Perfetto trace with `sched` and Lynx's own trace categories, taken during step 3, would show which.

## Effect on the benchmark

In run 4, the second 3,000 dp/s fling of every Lynx timed run is this lost swipe, so Lynx's fling numbers at that
speed include it. The report marks it.
