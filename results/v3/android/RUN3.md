# Android run 3 (22 December 2026): latest versions

Same phone (Mi 11X Pro), harness, method and protocol as run 2 (`README.md`): warm-ups, then 6 main rounds in
shuffled order (seed 20261222), then the drag block with Pointer location on. Main block 09:58–15:37 IST, drag block
15:37–16:20; 14 runs re-measured 18:30–18:45 (below). Battery 100 %, thermal status nominal throughout, no thermal
pauses.

What changed from run 2 (details in `../VERSIONS.md`): Flutter 3.50.4 (was 3.50.3); One 3.19.0 (was 3.15.1); Rune dev
f0dd562 (was f8c738f, 541 commits later); JavaScript tooling updated with `bun update --latest` (installs with bun,
type checks with tsrs, Babel 8 at the top level; Metro still compiles with its own Babel 7.29.21). Every other
framework was already at its latest release. NitroUI keeps React 19.3.0 (with 19.3.1 it opens to a blank screen).
Full tables: [mi11xpro-v3-run3-report.md](mi11xpro-v3-run3-report.md).

## A fault in this run, and what was done about it

During the run a keep-screen-on page from the bench's own phone keep-alive script (meant only for the build phase, and
not stopped as intended) came to the front every 5 minutes. When that happened during a run, the page covered the app
and took the taps and swipes. The traces show it directly (the page's process received the input events); in run 2
the page never appears during a run.

- The repeat rule caught it in the timed and recorded runs: 56 first attempts saw fewer gestures than were sent and
  were repeated at once; every repeat was complete and none of them shows the page. Every app has 6 rounds there.
- 14 kept runs still show the page and are left out of the tables (listed with the reason in the report and in
  `raw/mi11xpro-v3-run3-excluded.json`): 8 recorded runs (Flutter ×2, Whisker ×2, RN + Loom ×2, Lynx, NitroUI; the
  page appeared during the recording without taking input) and 6 drag runs (DartNative ×2, Rune, One, Whisker, Flutter;
  the page took the drags).
- The keep-alive was stopped (no process, no scheduled job), and the same 14 runs were measured again in their own
  rounds, with the same phone settings, on 22 December 18:30–18:45 (`raw/mi11xpro-v3-run3-redo*`). None of them shows
  the page or lost a gesture. They replace the 14 in the tables, so every app has 6 rounds in every test.

## Ranking (post-hoc, same method as run 2)

| App | Average place | Place range (drop one test) | Run 2 |
| --- | --- | --- | --- |
| NSH (Rust) | 2.37 | 1–2 | 2.12 |
| Flutter | 2.49 | 1–3 | 2.62 |
| NSH (TS) | 2.74 | 2–4 | 2.62 |
| Rune | 3.41 | 3–4 | 4.78 |
| NitroUI | 4.47 | 5–6 | 4.45 |
| RN + Loom | 4.50 | 5–6 | 5.24 |
| DartNative | 5.52 | 7–9 | 5.34 |
| Whisker | 5.83 | 7–9 | 5.56 |
| One | 6.22 | 7–10 | 6.45 |
| React Native | 6.75 | 9–11 | 6.96 |
| Lynx (provisional) | 7.56 | 10–11 | 6.38 |

Groups (overlapping place ranges chain): **1.** NSH (Rust), Flutter, NSH (TS), Rune. **2.** NitroUI, RN + Loom.
**3.** DartNative, Whisker, One, React Native, Lynx.

## Run 2 against run 3 (order and tie groups, not raw ms)

Same as run 2:
- NSH (Rust), Flutter and NSH (TS) are still the top three by average place.
- Cold start: Whisker and both NSH apps lead, One last (rank correlation 0.96).
- Activity open: Rune and Flutter lead, Lynx far behind at 1.6 s (0.99).
- Chip settled: Flutter in the first group (0.91); flings: blank rows and late frames (0.91–1.00); memory: NSH (Rust)
  lowest, One and Lynx highest (0.99).

Changed:
- **Rune's slow-drag stall is gone with the new revision.** Runs 1 and 2 measured 848 and 849 ms (last place); run 3
  measures −13 ms (first, tied with Flutter at 8 ms). Per round Rune is near +7 ms in rounds 0 and 1 and −8 to −24 ms
  in rounds 2 to 5. The old figure meant the list did not follow the finger during the drag at all
  (each drag lasts 1.5 s and is scored from 0.2 s, so content that never moves scores about 850 ms); with the new
  revision it does. A negative gap means the list reached the screen slightly before Pointer location's drawing of
  the finger, which itself lags the real finger. Checked against the gesture helper's scripted finger path (rounds 2
  and 4, Rune and Flutter): Rune's list is not ahead of the real finger. Pointer location's marker trails the scripted
  finger by about 33 ms in the Flutter recordings, and Flutter's list by the same (hence Flutter's 0); Rune's list
  reaches the screen about 20 ms before the marker, so, if the marker's own delay is the same in both recordings, Rune's
  list trails the real finger by roughly 13–15 ms against Flutter's 33 ms. (The Rune recordings' video-to-trace sync
  is weaker, 0.6 of presents matched against 1.0 for Flutter, so their absolute times are not used.) After the finger
  lifts, both lists keep moving with their fling, with no snap back. This one change moves Rune from 4.78 to 3.41 and
  into the first group.
- Below the top group the order regroups: run 2 had one group of eight; run 3 separates NitroUI and RN + Loom (5–6)
  from DartNative, Whisker, One, React Native and Lynx (7–11).
- Still unstable between runs (as between runs 1 and 2): Log in → Home (0.81), first
  working tap (0.89), eye toggle settled (0.52), slow-drag gap (0.36, mostly Rune and Lynx: Lynx 29 → 62 ms).

Nothing here is attributable to the JavaScript tooling update for React Native and RN + Loom: Metro compiles with
the same nested Babel, and their release APKs are the same size as in run 2.
