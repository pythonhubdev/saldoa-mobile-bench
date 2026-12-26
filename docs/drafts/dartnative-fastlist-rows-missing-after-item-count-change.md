# Draft issue for DartNative (not filed)

**FastList on Android: after the item count shrinks and grows back, some rows are never drawn (licensed builds only)**

DartNative 1.17.0 (framework abec7afb1aa, engine 9f9bc09a1df5), release APK, arm64-v8a. iQOO Z6 Pro, Android 14
(Funtouch OS 14), 90 Hz. Found while checking the Saldoa mobile benchmark (`apps/dartnative` in this repository),
26 December 2026.

## What happens

The Activity screen is a `FastList` (`recycleItems: true`, no `itemExtent`) of about 11,700 items of five fixed
heights (summary 62, day header 52, transaction row 65 or 66 for a card's last row, spacers 16 and 32). A filter chip
replaces the list's data: `items.value = Items.build(filter, query)` feeds a `ValueListenableBuilder` that rebuilds
the `FastList` with the new `itemCount` and `itemBuilder`, then `controller.jumpToItem(0)`.

1. Open Activity: the list is complete.
2. Tap "Money out" (fewer items), then "Money in", then "To review": each list is complete.
3. Tap "All" (the original, longer list): the list keeps its geometry, but several rows near the top are not drawn:
   the summary card, the first "To review" row, and two of Today's rows. The list's own background shows through in
   their place (the benchmark paints it magenta) and stays at rest; scrolling the rows out and back in draws them.

It happens on every return to "All": 16 of 16 times on 26 December (two app launches, 8 filter taps each, 900 ms and
2.5 s apart), and in all 12 returns to "All" in the 6 recorded runs of our Android run 4 (video).

## What we ruled out

Each variant was built and run with the same 8-tap sequence, twice (16 taps):

| Build | Returns to "All" with missing rows |
| - | - |
| As shipped (licensed build, `recycleItems: true`) | 4 of 4 |
| Licensed build, `recycleItems: false` | 4 of 4 |
| Licensed build, `FastList` given `key: ValueKey(items)` (remounted on each data change) | 0 of 4 |
| **Same source, built without the licence key** (`recycleItems: true`) | **0 of 4** |

The only difference between the last build and the shipped one is the licence: the app code is identical (the
APKs differ only in `libapp.so`, whose strings differ in the licence-check code). Our rows are stateless widgets with
no keys and no cell-local state, built from immutable data; the item count, heights and data are the same in both
builds. So this looks like DartNative's list, in the code path a licensed build takes, not the app.

## Minimal repro (from the benchmark app)

    git clone https://github.com/pythonhubdev/saldoa-mobile-bench && cd saldoa-mobile-bench/apps/dartnative
    dn build apk --release --target-platform android-arm64 --dart-define=DN_LICENSE_KEY=<your key>
    # install, Log in, Activity tab, tap Money out, Money in, To review, then All

A standalone app with only a `FastList` was not built yet.

## Expected

After the data changes back, every row in the viewport is drawn, as in the unlicensed build and on first open.

## Effect on the benchmark

Our "filter chip to settled" (finger lift to the screen settling, from video) times DartNative's return to "All" to
a screen that settles on incomplete content. Re-checked in run 4's videos (26 December, after run 4 was published):
in all 6 rounds the two returns to "All" (taps 4 and 8 of 8) end with about 28 of the list's 900 half-resolution
lines magenta; the other 6 taps end complete. The published median (54 ms, tied first) is unchanged if those taps
count as never complete (54 ms) and is 52 ms over the complete taps only, because they are 2 of 8 taps and the
median sits between the 4th and 5th. Run 4's published results are left as they are; run 5 reports which taps end on
incomplete content.
