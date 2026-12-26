# Android run 5 (26–27 December 2026): iQOO Z6 Pro, touchplay input

**A replicate of run 4 on the same phone, with a new seed (20261226) and four rebuilt apps (One, NSH (TS), NSH (Rust), RN + Loom; the other seven are run 4's builds).** Phone, settings and
input as in run 4: iQOO Z6 Pro (I2126), Android 14, 90 Hz fixed, density 352; input through `touchplay`, a small tool
run over USB debugging that adds a virtual touchscreen (taps held 40 ms, swipes report a position every 4 ms); the same
input reaches all 11 apps. One refresh, and so the tie threshold, is 11.1 ms. Method: METHODOLOGY-v3.md, amendments of
26 December 18:30 and 19:45 IST, and the analysis note of 27 December. Versions: `../VERSIONS.md` ("Android run 5").

What changed since run 4 (everything else is the same build):

| App | Run 4 | Run 5 |
| --- | --- | --- |
| One | 3.25.1 | 3.26.1, and the One team's PR #2 (Nate Wienert, merged 26 Dec): a lighter Activity list and Home dots |
| NSH (TS) and NSH (Rust) | 0.11.0 | 0.11.1 |
| RN + Loom | Loom main 0d81600 | Loom main 9dd4047 |

Protocol as in run 4: warm-ups, then 6 main rounds in shuffled order (20:28–00:21 IST), then the drag block with Pointer
location on (00:21–00:58). 275 runs: none failed, none repeated, no crashes, no cooling waits (thermal status 0;
battery 34–36 °C). Test 2 (first working tap) now starts from a plain black screen inside the main run, so it was not
measured again separately as in run 4. Full tables: [iqooz6pro-v3-run5-report-droplost.md](iqooz6pro-v3-run5-report-droplost.md)
(headline) and [iqooz6pro-v3-run5-report.md](iqooz6pro-v3-run5-report.md) (lost flings included).

Thanks to the One team (Nate Wienert) for PR #2. It changed only One's app. It also brings two data shortcuts that
the other 10 apps do not use: each transaction stores a bitmask of the filters it passes, and a day header's text is
made only when the header is drawn (`apps/one/README.md`). Both are in run 5's One build, so One's change from run 4
includes them along with the version update.

## Ranking (post-hoc, same method and the same 8 tests as run 4)

| App | Average place | Place range (drop one test) | 1 Cold start (content) | 2 First tap | 3 Screen change | 4 Tap | 5 Blank rows | 6 Late frames | 7 Drag lag | 8 Memory |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| NSH (Rust) | 2.22 | 1–2 | 1.0 | 1.0 | 4.5 | 3.2 | 1.0 | 3.0 | 3.0 | 1.0 |
| NSH (TS) | 2.26 | 1–2 | 2.0 | 1.0 | 4.0 | 3.5 | 1.0 | 1.6 | 3.0 | 2.0 |
| Flutter | 3.34 | 3–4 | 6.0 | 8.0 | 1.5 | 1.0 | 1.0 | 5.2 | 1.0 | 3.0 |
| Rune | 3.59 | 3–5 | 2.0 | 11.0 | 1.0 | 1.0 | 1.0 | 8.2 | 1.0 | 3.5 |
| RN + Loom | 4.38 | 4–7 | 6.0 | 1.0 | 9.0 | 4.0 | 5.0 | 1.0 | 3.0 | 6.0 |
| One | 4.50 | 5–8 | 4.0 | 8.0 | 2.5 | 1.8 | 6.8 | 1.0 | 3.0 | 9.0 |
| NitroUI | 4.67 | 6–8 | 6.0 | 8.0 | 6.0 | 3.0 | 1.0 | 2.4 | 3.0 | 8.0 |
| DartNative | 5.05 | 6–9 | 10.0 | 5.0 | 4.5 | 1.8 | 8.8 | 2.4 | 3.0 | 5.0 |
| React Native | 5.88 | 8–10 | 4.0 | 5.0 | 8.0 | 8.8 | 7.2 | 1.0 | 3.0 | 10.0 |
| Whisker | 6.22 | 9–10 | 6.0 | 1.0 | 10.5 | 8.0 | 4.2 | 10.0 | 3.0 | 7.0 |
| Lynx | 8.28 | 11–11 | 10.0 | 5.0 | 7.0 | 10.2 | 1.0 | 11.0 | 11.0 | 11.0 |

Groups (overlapping place ranges chain): **1.** NSH (Rust), NSH (TS). **2.** Flutter, Rune, RN + Loom, One, NitroUI,
DartNative, React Native, Whisker (the ranges chain from 3rd to 10th, so no order is claimed inside this group). **3.** Lynx.
With the lost flings included the ranking is identical.

**Two phones, same picture.** On the Mi 11X Pro (run 3) and the iQOO Z6 Pro (runs 4 and 5), the same four apps led
(NSH Rust, NSH TS, Flutter, Rune) and Lynx was last. DartNative was 7th, 7th and 8th. Across all five runs (runs 1–3
on the Mi 11X Pro, 4–5 on the iQOO, apps updated to their latest versions along the way), NSH (Rust) had the best
average place and NSH (TS) was in the top three (RUN3.md, RUN4.md and the run 1–2 reports).

### DartNative's filter chip value, shown both ways

DartNative's list leaves rows undrawn after each return to "All" (a DartNative bug in licensed release builds; draft
issue, not filed: `../../../docs/drafts/dartnative-fastlist-rows-missing-after-item-count-change.md`). In run 5, as in
run 4, 2 of 8 chip taps (the 4th and 8th, the returns to "All") end with about 28 of 900 list lines still showing the
magenta sentinel, in all 6 recorded runs (12 of 12). Every other app ends all 48 chip taps on complete content. The
ranking uses the measured value (the person's decision: run as shipped, with a note). Two other readings:

| Reading | DartNative average place | DartNative position | Rest of the order |
| --- | --- | --- | --- |
| As measured (headline) | 5.05 | 8th | as above |
| DartNative placed last on the filter chip tables | 5.58 | 8th | unchanged |
| Filter chip tables left out for every app | 4.96 | 8th | unchanged (One 4.41 and NitroUI 4.42 come close to a tie) |

DartNative is 8th in all three, so the bug does not change its position in this run.

## Run 4 and run 5 side by side

| App | Run 4 average place | Run 5 average place | Built differently in run 5? |
| --- | --- | --- | --- |
| NSH (Rust) | 2.34 (1st) | 2.22 (1st) | yes, NSH 0.11.1 |
| NSH (TS) | 2.47 (2nd) | 2.26 (2nd) | yes, NSH 0.11.1 |
| Rune | 3.23 (3rd) | 3.59 (4th) | no |
| Flutter | 3.30 (4th) | 3.34 (3rd) | no |
| NitroUI | 4.25 (5th) | 4.67 (7th) | no |
| RN + Loom | 4.38 (6th) | 4.38 (5th) | yes, Loom main 9dd4047 |
| DartNative | 4.81 (7th) | 5.05 (8th) | no |
| One | 4.89 (8th) | 4.50 (6th) | yes, One 3.26.1 and PR #2 |
| React Native | 5.78 (9th) | 5.88 (9th) | no |
| Whisker | 6.62 (10th) | 6.22 (10th) | no |
| Lynx | 8.09 (11th) | 8.28 (11th) | no |

**Order and groups.** The top two and the last place are the same. Rune and Flutter swap 3rd and 4th, and they share a
group in both runs. In run 5 the middle groups merge into one group from 3rd to 10th. A place inside that group can
move from run to run without any build changing.

**What the version updates changed (apps built differently).** Medians, run 4 → run 5:

- **One** (3.26.1 and PR #2) changed the most. Blank rows during the burst of 5 flings: 56 % of the scrolling time →
  1.3 %. Memory 10 s after scrolling: 171 → 151 MB. Activity tab to complete Activity: 171 → 154 ms. Filter chip to
  settled: 66 → 58 ms. Its average place improves from 4.89 to 4.50, and it rises from 8th to 6th.
- **NSH (TS and Rust)** (0.11.1): first working tap 606 → 561 ms (TS) and 579 → 551 ms (Rust). Both now share 1st place
  on test 2. Their other values move by no more than they do for apps that were not rebuilt.
- **RN + Loom** (Loom main): no change beyond spread. Its average place is the same, 4.38.

**What is spread (apps not rebuilt: Flutter, DartNative, Rune, NitroUI, React Native, Whisker, Lynx).**

- **Cold start is slower in run 5 for every app**, rebuilt or not. "Displayed" is 5–37 ms later (Flutter 359 → 396,
  React Native 322 → 359, NitroUI 332 → 356, DartNative 345 → 365), and cold start to content 3–40 ms later. Since
  apps that were not rebuilt moved as much as the others, this comes from the session, not the builds. One difference
  between the sessions: the battery was at 100 % throughout run 5 and at 75–95 % in run 4 (charging in both). Whether
  that is the cause was not tested.
- **NitroUI** 5th → 7th: its Log in → Home (156 → 152 ms) and Activity (165 → 165 ms) are unchanged. In run 4 Rune's
  wide spread on Log in → Home (IQR 119–156 ms) tied the whole field from 121 to 156 ms, NitroUI included. In run 5
  Rune's spread is narrow, so NitroUI (152 ms) forms its own group behind seven apps. Its place on screen change drops
  from 2.5 to 6.0 without NitroUI getting slower.
- **DartNative** 7th → 8th: unchanged values (cold start to content 764 → 767 ms, chip settled 54 → 53 ms, memory 127 →
  128 MB). One moved ahead of it.

## Cold start: both numbers for every app

"Cold start to content" is ranked: Welcome drawn on screen, from the recorded runs' video, counted from Android's
startup start. "Cold start to first frame" is shown and not ranked: Android's own "Displayed" time (Perfetto
android_startups), from the timed runs, which record no video. Medians of per-round medians, ms:

| App | First frame ("Displayed"), run 5 | Content (ranked), run 5 | Gap | Run 4: first frame / content |
| --- | --- | --- | --- | --- |
| NSH (Rust) | 294 | 518 | 224 | 289 / 503 |
| NSH (TS) | 301 | 569 | 268 | 292 / 541 |
| Rune | 350 | 555 | 205 | 345 / 548 |
| One | 337 | 632 | 295 | 311 / 625 |
| React Native | 359 | 634 | 275 | 322 / 618 |
| RN + Loom | 341 | 681 | 340 | 326 / 641 |
| NitroUI | 356 | 693 | 337 | 332 / 674 |
| Whisker | 301 | 735 | 434 | 289 / 732 |
| Flutter | 396 | 743 | 347 | 359 / 720 |
| DartNative | 365 | 767 | 402 | 345 / 764 |
| Lynx | 429 | 780 | 351 | 416 / 746 |

The two numbers differ in two ways. The content number is read while the screen is being recorded, which slows
Android's startup. It also includes the window-open hand-off: "Displayed" ends at the app's first frame, and Welcome
reaches the screen after that. Whisker and DartNative have the longest gap (434 and 402 ms). Whisker's first frame is among the earliest and DartNative's
is mid-field, but both show content among the last.

DartNative's published Saldoa cold start (298 ms, their `benchmarks/saldoa`, Xiaomi 11 Lite 5G NE) is a "Displayed"-type
number. Here, DartNative's "Displayed" is 365 ms in run 5 and 345 ms in run 4. Both runs use DartNative release builds
with a licensed key (`dn build apk --release`): there is no VM service in the launch log, and `libapp.so` is AOT.

## Memory after scrolling

Test 8 averages two readings: PSS peak during the flings, and PSS 10 s after the last fling. Medians, MB (run 4 → run 5):

| App | Peak during flings | 10 s after the last fling |
| --- | --- | --- |
| NSH (Rust) | 109 → 109 | 107 → 107 |
| NSH (TS) | 119 → 119 | 116 → 116 |
| Flutter | 125 → 125 | 119 → 121 |
| Rune | 125 → 125 | 125 → 126 |
| DartNative | 129 → 130 | 127 → 128 |
| RN + Loom | 138 → 138 | 139 → 140 |
| Whisker | 147 → 146 | 144 → 144 |
| NitroUI | 147 → 148 | 147 → 147 |
| One | 174 → 165 | 171 → 151 |
| React Native | 183 → 187 | 184 → 186 |
| Lynx | 741 → 758 | 742 → 721 |

The order is the same for both readings. Measuring after scrolling does not move any app relative to another.

## Notes on this run's data

- **Lost log markers (7 of 264 runs).** In 3 timed runs (Rune round 2, NitroUI round 4, React Native round 5) and
  4 first-working-tap runs (DartNative round 0, Flutter round 3, Lynx round 4, React Native round 4), the app's
  marker lines did not reach the log. Values that need them (test 2, Log in → Home, Activity, and the "Displayed" table)
  have n = 5 for those apps. Run 4's main run treated such runs the same way. Nothing else in those runs is affected.
- **Drag block analysis.** In 4 of DartNative's 6 drag runs, the video analysis found a seventh "pointer" segment. It
  is the home screen's yellow icons passing through the drag column during DartNative's window-open animation, before
  any gesture, which lasts longer than 0.5 s for DartNative. Yellow in the first 3 s of each video is now ignored for
  every app (drags start after about 10 s). This changes no number: the drag lag values are the same with or without
  it, here and in run 4 (where 5 DartNative drag runs showed the same extra segment); it only clears the warning.
- **Flings the app did not act on** (same rule as run 4): Lynx 6 of 24 of the 3,000 dp/s flings (timed and recorded),
  and 2 of 30 burst flings (recorded). Every other app: 0.

Touch-down delay (not ranked): `raw/iqooz6pro-v3-run5-downdelay.json`.
