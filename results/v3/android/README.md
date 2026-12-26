# Benchmark v3, Android: Mi 11X Pro (run twice, 20 and 21 December 2026)

Method: [METHODOLOGY-v3.md](../../../METHODOLOGY-v3.md). The benchmark was run twice on the same phone, with the same
builds and the same harness:

- **Run 1**, overnight 20–21 December (00:11–04:44 IST): [mi11xpro-v3-report.md](mi11xpro-v3-report.md).
- **Run 2**, 21 December (08:21–13:40 IST): [mi11xpro-v3-run2-report.md](mi11xpro-v3-run2-report.md).
- **Run 3**, 22 December, every framework on its latest version: [RUN3.md](RUN3.md) (summary, ranking, run 2 against
  run 3) and [mi11xpro-v3-run3-report.md](mi11xpro-v3-run3-report.md); charts in [charts/run3/](charts/run3/).

**The cards in [cards/](cards/) are run 4** (iQOO Z6 Pro; see [RUN4.md](RUN4.md)); run 3's are in [cards/run3/](cards/run3/), run 2's in [cards/run2/](cards/run2/). **The numbers below and the charts in charts/ are run 2.** Run 1 is the check: the section "Run 1 against run 2"
says where the two agree and where they do not. The phone ran faster in the morning (run 1 started on a battery
charging from 8 %), so the comparison is about order and tie groups, not raw milliseconds.

Charts (run 2): [charts/](charts/); run 3: [charts/run3/](charts/run3/). Screenshots of every app's three screens at rest
(0 sentinel pixels in every Activity screen): [screens/](screens/).

## Summary (run 2)

Medians of 6 rounds; every app has all 6 rounds in every table of run 2. "Tied" means the same tie group in the
report (a gap under 8.3 ms, one refresh at 120 Hz, or overlapping per-round IQRs). Each line names its screen.

1. **Cold start to first Welcome frame** (Welcome): NSH (TS) 182 ms, NSH (Rust) 183 ms and Whisker 184 ms are tied
   first. Rune 194 ms; RN and Loom 205–209 ms; DartNative and Flutter 225–231 ms; NitroUI 241 ms; Lynx 260 ms; One
   273 ms. Cold start ends at the app's first presented frame (see Method notes).
2. **Cold start to first working tap** (Welcome → Home): both NSH apps lead (599–617 ms). Loom, One, Flutter,
   Whisker, NitroUI and Lynx are tied at 640–658 ms, then DartNative 658 ms, Rune and RN 673 ms. The tap loop, every
   50 ms, adds up to 50 ms of granularity to every app.
3. **Screen change**:
   - Log in → complete Home: Flutter 75 ms and Rune 80 ms lead; Lynx and One 121–123 ms; most others 132–153 ms;
     Whisker 163 ms.
   - Activity tab → complete Activity with 10,000 rows: Rune 98 ms and Flutter 106 ms lead. NitroUI 123 ms, One and
     DartNative 137–144 ms, both NSH apps 158–164 ms, RN and Loom 202–205 ms, Whisker 236 ms. **Lynx 1,627 ms.**
4. **Tap to response**, from finger lift:
   - Eye toggle on Home, first frame: seven apps are tied at 48–54 ms (Lynx, Flutter, Rune, DartNative, Loom, One,
     NitroUI); both NSH apps 57–58 ms, Whisker 65 ms, RN 69 ms.
   - Eye toggle settled (video): nine apps are tied at 51–58 ms; RN and Whisker 70–71 ms.
   - Filter chip on Activity, settled (video): Flutter 64 ms leads; DartNative, Rune, NSH (Rust) and One 74–82 ms;
     Loom, NitroUI, NSH (TS) and RN 91–98 ms; Whisker 115 ms; **Lynx 1,012 ms**.
   - Whisker's chip "first frame" of 44 ms is a frame with no visible change, so use the settled table.
5. **Blank rows** (Activity, sentinel magenta, from video): at ~3,000 dp/s every app is at or near 0 % except
   DartNative at 2.1 % of scrolling time. At ~8,000 and ~15,000 dp/s Flutter, Lynx, NitroUI, Rune and both NSH apps
   stay at 0 %; Whisker 0–0.3 %, DartNative 0.4 %, One about 1.9 %, **RN and Loom 2.8–3.4 %**. The apps did not
   fling the same distance (see below), so compare the distance columns too.
6. **Late frames** (Activity, SurfaceFlinger): RN, Loom, Flutter and both NSH apps are at 0 % on the 8k, 15k and
   burst flings. NitroUI and DartNative 0.1–0.9 %, Rune and One 0.5–2.4 %, Whisker 1.6–12.9 %, **Lynx 17–35 %**.
   On the slow drag Flutter is 0.1 %, most apps 1–2.3 %, Lynx 46 %.
7. **Drag lag** (Activity, Pointer location, slow 1,000 px drag in 1.5 s): Flutter leads (0 ms, IQR 0–11). Both
   NSH apps, DartNative, NitroUI and Lynx are tied at 23–29 ms; Whisker, RN and Loom 34–41 ms; One 45 ms.
   **Rune's list does not follow a slow drag**: it moves at the start, stays still while the finger keeps moving,
   and jumps at the end (checked on the video). Its 849 ms is that gap, not a rendering latency.
8. **Memory** (Activity, PSS during flings): NSH (Rust) 123 MB and Rune 128 MB are lowest. DartNative, Flutter,
   NSH (TS) and Whisker 140–146 MB, Loom 165 MB, RN and NitroUI 179–180 MB. **One 394 MB and Lynx 844 MB.**

## Ranking (added after run 1, not part of the method)

METHODOLOGY-v3.md declares no composite score. This ranking was asked for after run 1, so its weights were chosen
then, and it should be read with that in mind. Method (`tools/v3/rank3_android.py`):
- In each report table, an app's place is its tie-group place: 1 + the number of apps in strictly better groups, so
  tied apps share a place.
- Tests with several tables are averaged first, then the 8 tests are averaged with equal weight.
- Groups: each test is dropped in turn and the order recomputed; apps whose place ranges overlap form one group.

**Run 2 groups:** 1. NSH (Rust), Flutter, NSH (TS). 2. Everyone else: the place ranges of the other eight apps
overlap in a chain (Whisker's 6–10 joins the middle to the bottom), so no order is claimed among them.

| App | Average place | Place range (drop one test) | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| NSH (Rust) | 2.12 | 1–2 | 1.0 | 1.0 | 5.5 | 4.2 | 1.0 | 1.2 | 2.0 | 1.0 |
| Flutter | 2.62 | 1–3 | 7.0 | 3.0 | 1.0 | 1.2 | 1.0 | 2.2 | 1.0 | 4.5 |
| NSH (TS) | 2.62 | 2–3 | 1.0 | 1.0 | 5.5 | 5.8 | 1.0 | 1.2 | 2.0 | 3.5 |
| NitroUI | 4.45 | 4–5 | 9.0 | 3.0 | 5.5 | 2.5 | 1.0 | 4.6 | 2.0 | 8.0 |
| Rune | 4.78 | 4–7 | 4.0 | 10.0 | 1.0 | 1.5 | 1.0 | 8.2 | 11.0 | 1.5 |
| RN + Loom | 5.24 | 5–8 | 5.0 | 3.0 | 8.0 | 4.0 | 5.5 | 2.4 | 7.0 | 7.0 |
| DartNative | 5.34 | 4–8 | 7.0 | 9.0 | 4.5 | 2.5 | 9.2 | 5.0 | 2.0 | 3.5 |
| Whisker | 5.56 | 6–10 | 1.0 | 3.0 | 10.5 | 7.2 | 2.5 | 8.2 | 7.0 | 5.0 |
| Lynx | 6.38 | 9–11 | 10.0 | 3.0 | 7.0 | 6.0 | 1.0 | 11.0 | 2.0 | 11.0 |
| One | 6.45 | 8–11 | 11.0 | 3.0 | 3.5 | 1.5 | 5.0 | 7.6 | 10.0 | 10.0 |
| React Native | 6.96 | 9–11 | 5.0 | 10.0 | 8.0 | 9.2 | 5.5 | 2.4 | 7.0 | 8.5 |

Columns 1–8 are the eight tests' average places.
- **Lynx is provisional.** Our Lynx app gives its `<list>` all 10,000 rows at once. That is the shared spec for every
  app, but Lynx's `<list>` docs recommend loading more items as the user scrolls (`scrolltolower`), and ReactLynx
  diffs and ships every item description up front (see `apps/lynx/README.md`). Its Activity-open and chip numbers
  may therefore reflect the spec more than Lynx itself.
- **Rune's drag lag** is a bug (the list stops following a slow drag), not a speed, and it counts as last place.

## Run 1 against run 2

**Confirmed** (the same in both runs under the tie rule):
- **The leading group**: NSH (Rust), NSH (TS) and Flutter, with average places 2.1–2.2 in run 1 and 2.1–2.6 in run 2.
- **Cold start**: NSH (Rust), NSH (TS) and Whisker tied first both times; One last both times. Order agreement
  (Spearman) 0.92.
- **Activity open**: Rune first, Flutter next, Lynx far last (1,994 and 1,627 ms). Order agreement 0.99.
- **Chip settled**: Flutter first both times (tied with Rune in run 1); Whisker and Lynx last. Order agreement 0.95.
- **Blank rows and late frames on flings**: nearly the same apps at 0 % (Whisker joins them at 15k in run 2) and the
  same order (agreement 0.90–0.99): RN and Loom the most blank rows, Lynx the most late frames.
- **Memory**: NSH (Rust) and Rune lowest, One and Lynx highest, in both runs (agreement 0.97–0.99).
- **Rune's drag behaviour**: 848 and 849 ms; the same stall on video in both runs.

**Not confirmed** (the runs disagree, so read these tables with care):
- **Below the leading group, the order changes.** Run 1 split the other eight into two groups (RN + Loom, Rune,
  NitroUI, DartNative; then React Native, Whisker, One, Lynx); run 2 cannot separate them. Whisker moved from 6.7 to
  5.6 and Lynx from 7.5 to 6.4; React Native went from 6.5 to 7.0.
- **Eye toggle** (first frame and settled): almost every app is within one or two refreshes of every other, and the
  tie groups changed between runs (order agreement 0.42–0.65). Treat this test as a near-tie for all but the slowest
  two apps.
- **First working tap and Log in → Home**: order agreement 0.75–0.76; One and Whisker moved up, Loom moved down.
- **Slow drag**: late frames (agreement 0.58) and Lynx's drag lag (57 ms in run 1, 29 ms in run 2).

The run-1 ranking table is in the run-1 report's data and can be printed with
`tools/v3/rank3_android.py results/v3/android/mi11xpro-v3-report.md`.

## Data

| File | What |
| --- | --- |
| `raw/mi11xpro-v3-run2-runs.jsonl` | Run 2, one line per run as collected: gestures sent, markers, PSS samples, battery, thermal status, host load (warm-ups + 6 rounds × 11 apps × timed / first-tap / recorded) |
| `raw/mi11xpro-v3-run2-samples.jsonl` | Run 2, every sample the analyser extracted from each run's Perfetto trace and video |
| `raw/mi11xpro-v3-run2-drag-runs.jsonl`, `raw/mi11xpro-v3-run2-drag-samples.jsonl` | Run 2, the drag-lag block (Pointer location on), 6 rounds × 11 apps |
| `raw/mi11xpro-v3-runs.jsonl`, `raw/mi11xpro-v3-samples.jsonl`, `raw/mi11xpro-v3-drag-*.jsonl` | Run 1, the same files |
| `mi11xpro-v3-run2-summary.json`, `mi11xpro-v3-summary.json` | Per-app medians and IQRs behind each run's tables |

Traces (~100 MB each) and screen recordings (~60 MB each) are kept on the measuring Mac in
`results/v3/android/data/` (git-ignored); every number can be recomputed from them with
`tools/v3/analyze3_android.py` and `tools/v3/report3_android.py`.

Rerun: `tools/v3/bench3_android.py --out <name>` (Pointer location off), then `--phase drag --out <name>-drag`
(Pointer location on), then `analyze3_android.py` for both and `report3_android.py <name> --drag <name>-drag`.

## Versions (built 20 December 2026, release, arm64-v8a)

| App | Version | Build notes |
| --- | --- | --- |
| Flutter | 3.50.3 stable (Dart 3.14.3), Impeller | `ListView.builder` + `itemExtentBuilder`; R8 |
| DartNative | 1.16.0 (Dart 3.14.4), **release** (licence key passed at build time) | `FastList`, `recycleItems: true`; R8 |
| React Native | 0.89.1, React 19.3.1, React Compiler 1.0, Hermes, Legend List 3.10.0 | R8 + resource shrinking |
| RN + Loom | Loom main 417e09f5 (0.89.0-rc.4) on RN 0.89.1, same JS and Legend List as RN, background JS mode, snapshots off | R8 + resource shrinking |
| Lynx | Lynx Android SDK 4.3.0, @lynx-js/react 0.130.1, rspeedy 0.19.5, own Kotlin host | `<list>` with reuse identifiers, IFR on; R8 |
| NSH (TS) | 0.10.1 (b799cb0) | NSH `List` |
| NSH (Rust) | nsh-core 0.10.1 | NSH `list`, fat LTO |
| NitroUI | 0.7.0, React 19.3.0 | NitroUI `List`, fixed heights; R8 |
| One | CLI 3.15.1, React Compiler | `VirtualList` (no fixed-height API) |
| Whisker | 0.19.7 (whisker-runtime-android 0.1.30) | `List`; LTO; no R8 (see below) |
| Rune | dev f8c738f7, Rust 1.99.1 | `El::virtual_rows` with fixed heights; minify on |

Each app's README has a "v3" section: exact build command, the performance guidance applied (with its URL) and what
was skipped and why.

## Method notes and caveats (read before the tables)

**Method**

- **Input**: every tap and swipe was scripted through the bench's gesture helper (`tools/gesture`), as in v2, on the
  real phone. HyperOS shows a small floating button at the right edge while the helper runs; that strip is excluded
  from all pixel analysis.
- **Settings**: adb could not write any setting on this phone. Keep-screen-on and Pointer location were switched
  through the Settings UI by `tools/v3/settings_toggle.py`. Adaptive brightness could not be turned off;
  `cmd display set-brightness 0.4` was applied before each block. Airplane mode and Do Not Disturb were on.
- **Blocks**: in each run the main block (Pointer location off) and the drag-lag block (Pointer location on) ran
  separately and never mixed. Run 1 did the drag block first; run 2 did it last.
- **Repeat rule** (in the method since 21 December, before run 2): a timed or recorded run with missing gestures is
  repeated at once, up to 2 times, for any app. Run 2 needed no repeats. In run 2, round 2 was restarted from its
  beginning after the host session controlling the run was interrupted; the interrupted round's runs are not used.
- **Cold start end point**: cold start ends at the app's first presented frame after startup begins. The method's
  first version ended it at the first frame at or after the app's `welcome_ready` marker; two apps (NSH (TS) and
  React Native) log that marker from JavaScript after Welcome is already on screen, which added 50–90 ms to theirs
  in run 1. Both rules are in the reports; the first-frame rule is used everywhere else.
- **Drag lag is measured against Pointer location's own marker**, which the system draws one input frame late
  itself. It is the same for every app, so it compares apps; it is not an absolute finger-to-photon latency.
- **Video ↔ trace sync.** Screen-recording frame times jitter by a few ms. The analyser finds the clock offset that
  puts a video frame next to the most app presents, and uses each tap's single isolated frame to decide which refresh
  is which. Taps measured from video (settle time) carry about ±1 refresh of uncertainty; trace-based numbers do not.
- **First working tap**: where the frame that showed Home was presented before the app logged `home_ready` (the
  marker lags a busy UI thread), the last frame before the marker is used; those runs are listed in each report.
- **Fling speeds** were calibrated from the stroke itself: 1000 px in 152 ms (~3,000 dp/s), 57 ms (~8,000 dp/s),
  1100 px in 33 ms (~15,000 dp/s). Each framework's velocity tracker turns the same stroke into a different fling.
  With the same stroke, Flutter, Lynx and both NSH apps travel about 7,500 dp at 8k and 15k; the others about
  4,000 dp. Lynx and One reach only about 12,000 dp/s on the fastest stroke. Blank share is per scrolling time, so a
  longer, faster fling is the harder test; compare the distance columns before comparing blank shares.
- **What counts as blank**: DartNative's blank frames are mostly thin magenta seams under section headers while it
  scrolls (about 0.2–0.4 of a row), with an occasional row-high gap. RN and Loom show whole missing rows at
  speed. No app shows any sentinel at rest.
- **Rune drag**: the list stops following the finger during a slow drag; Rune's low late-frame share on the drag
  partly reflects that it produces no new frames while stalled.
- **Memory** is sampled with `dumpsys meminfo` after the timed run's frame measurements; the number of samples per
  app depends on how quickly `dumpsys` returns.
- **Conditions**: run 1 charged from 8 % to ~89 %, battery 37–40 °C. Run 2 was at 100 %, battery 31–40 °C. Thermal
  status was 0 before every run in both; no cool-down was needed.

**Builds**

- **DartNative is a release build this time** (v2 was profile). The licence key is compiled into the APK (as in any
  keyed DartNative release); APKs are not committed. With the phone offline, DartNative tries to exchange the
  licence at start and gives up after ~10 s (`Licence exchange deferred`); that background attempt overlaps the first
  seconds of each run.
- **Lynx**: the first visit to Activity costs about 1.6 s, because ReactLynx diffs and sends descriptions of all
  ~11,700 list items even though `<list>` only draws what is on screen; chip taps pay the same per new item set.
  R8 needed `-keep class com.lynx.** { *; }` (4.3.0's native code looks up a method by name).
- **React Native and Loom**: identical `src/`. Console is stripped except `console.info`, which carries the markers.
  `showImmediately` is set so rows are in the first commit. The sparkline is still a PNG (no vector drawing in core).
  When a filter leaves fewer rows than fill the screen, the space below the list shows the sentinel (no items there);
  this does not occur with the All filter used for scrolling.
- **Whisker**: text is Roboto, not Geist/Source Serif (Whisker resolves `font-family` with `Typeface.create(name)`,
  system fonts only); icons are inline SVG; no R8 (whisker-cng hard-codes `isMinifyEnabled = false`). Each item draws
  a 2 dp background strip at its bottom edge to hide sub-pixel sentinel hairlines.
- **NitroUI**: no letter spacing, no carousel snapping, system font in the search field, EaseOut instead of the
  spec's curve, PNG sparkline: the API has none of these in 0.7.0.
- **One**: rows sit at fractional pixels and leave 1 px blended seams (about rgb 245,182,237) between some rows.
  These do not meet the sentinel threshold (G < 90) and are not counted as blank. R8 is not under the app's control.
- **DartNative**: the Insights carousel does not snap (FastList pages only by whole viewport).
- **Rune**: pre-release. The Welcome entrance animation starts on the second frame; the 10,000 transactions are built
  in the first Activity tap handler (so they count toward that tap).
- **Flutter**: the list's magenta box stops one physical pixel short of the list's top and bottom edges to avoid a
  sub-pixel seam.
- Phone sharing: during the build phase several build agents used the phone at once and some of their screenshots
  were mixed up; the screenshots in `screens/` are my own, taken one app at a time after all builds were final.

**Not included this round**: Exact, native Kotlin. iOS has not run yet.
