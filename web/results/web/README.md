# Saldoa web benchmark: one max build per framework

SPEC2's three screens (Welcome, Home, Activity with 10,000 rows), served as static files and driven in Google Chrome on a Mac.
Each framework has one app here, its fastest build. Older versions and runs are in [HISTORY.md](HISTORY.md).

| App | Framework | Status |
| --- | --- | --- |
| `apps/tanstack-max` | TanStack Start 1.170 (React 19.3.1, React Compiler) | measured, run 11 |
| `apps/one-max` | One 3.32.0 | measured, run 11 |
| `apps/octane-app-max` | Octane 0.46.1 on its own app layer | measured, run 11 |
| `apps/nsh-max` | NSH 0.12.0, TSX | 1 round only (run 10, stopped) |
| `apps/flutter-max` | Flutter 3.50.4, WebAssembly | measured, run 11 |
| `apps/octane-tanstack-max` | Octane 0.46.1 on TanStack Start | measured, run 11 |
| `apps/rune-max` | Rune 53466eb, Rust and WebAssembly | measured, run 11 |
| `apps/tanstack-solid-max` | TanStack Start 2.0.0-rc.12 (Solid 2.0.6) | measured alone, run 12 |

Octane has two builds on purpose: the same app code on TanStack Start, and on Octane's own app layer, which loads faster but has
no TanStack router or server functions.

## Latest results: run 12 (2 January 2027, 20:06–20:25 IST), TanStack Start on Solid 2

One build, 5 rounds, seed 20270107: 5/5 rows, 42/42 taps in every row, 0 errors, nothing dropped or repeated.
Data: `results/mac-run12.jsonl`. Compared with run 11 from the same day; **the two sides were not timed in the same shuffled run**
(see the amendment).

| | Solid 2 on TanStack (run 12) | TanStack, React | Octane, own app layer | One | Octane on TanStack |
| --- | ---: | ---: | ---: | ---: | ---: |
| Average place, all seven builds | **1.25** | 2.00 | 1.75 | 2.00 | 2.25 |
| Cold load: Welcome ready | 1,176 ms | 1,482 ms | 1,307 ms | 1,665 ms | 1,730 ms |
| Cold load: download | 194 KB | 219 KB | 193 KB | 254 KB | 272 KB |
| Warm load | 214 ms | 220 ms | 210 ms | 230 ms | 241 ms |
| First working tap | 130 ms | 186 ms | 47 ms | 177 ms | 143 ms |
| Opening the page to Home shown (not ranked) | 162 ms | 214 ms | 163 ms | 218 ms | 223 ms |
| Log in to Home / Activity opens | 56 / 44 ms | 61 / 46 ms | 70 / 56 ms | 61 / 51 ms | 73 / 52 ms |
| Hide amounts / filter tap, settled | 28 / 24 ms | 28 / 23 ms | 28 / 24 ms | 27 / 33 ms | 28 / 24 ms |
| Blank fling frames | 7 | 12 | 13 | 7 | 12 |
| Renderer memory | 337 MB | 347 MB | 375 MB | 350 MB | 380 MB |

Flutter and Rune stay last (4.59 and 4.66).

- **Solid is first, and stays first whichever test is left out.** Its clear wins are cold load and memory. Warm load, screen
  changes, taps and dropped frames are ties. Octane on its own app layer has the earlier first working tap; counted to Home on
  screen the two are level.
- **Two of its leads are partly choices in this app, not Solid.** Loading Activity from its own file is worth about 110 ms of cold
  load (1,287 ms without it, in tuning tests), and 10 spare list rows instead of 4 is what lowers the blank frames. The
  other builds have not been given the same two changes.
- Places for all seven builds come from run 11 and run 12 rows ranked together:
  `cat results/mac-run11.jsonl results/mac-run12.jsonl > all.jsonl; cat results/mac-run11-warm.jsonl results/mac-run12.jsonl > warm.jsonl;
  python3 harness/rank_web.py all.jsonl --method=2 --warm=warm.jsonl`.

**Limits:** two separate runs; the Mac was on battery in run 12 and on AC power in run 11; TanStack Start for Solid 2 is a release candidate.

## Run 11: six builds (2 January 2027, 16:09–17:56 IST; warm load repeated 17:59–18:07)

Six max builds, 5 rounds, seed 20270105: 30/30 rows, 42/42 taps in every row, 0 errors, nothing dropped. One test was repeated:
the warm load, for all six apps (seed 20270106, 30/30 rows), because of a server fault described in the amendment below.
Data: `results/mac-run11.jsonl`, `results/mac-run11-warm.jsonl`.

| Place | App | Average place | Place if one test is dropped | 1 Cold | 2 Warm | 3 First tap | 4 Screens | 5 Taps | 6 Blank | 7 Dropped | 8 Memory |
| --- | --- | ---: | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Octane max, own app layer | 1.44 | 1–3 | 1 | 1 | 1 | 1 | 1 | 2.5 | 1 | 3 |
| 2 | TanStack max | 1.56 | 1–4 | 2 | 1 | 3 | 1 | 1 | 2.5 | 1 | 1 |
| 3 | One max | 1.62 | 1–4 | 3 | 1 | 3 | 1 | 1 | 2 | 1 | 1 |
| 4 | Octane max on TanStack | 1.81 | 2–4 | 4 | 1 | 1 | 1 | 1 | 2.5 | 1 | 3 |
| 5 | Flutter max | 3.94 | 5–6 | 5 | 6 | 5 | 3 | 2 | 1 | 3.5 | 6 |
| 6 | Rune max | 4.00 | 5–6 | 6 | 5 | 6 | 6 | 2 | 1 | 1 | 5 |

| | Octane, own app layer | TanStack | One | Octane on TanStack | Flutter | Rune |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Cold load: Welcome ready | 1,307 ms | 1,482 ms | 1,665 ms | 1,730 ms | 10,459 ms | 23,956 ms |
| Cold load: download | 193 KB | 219 KB | 254 KB | 272 KB | 2.0 MB | 4.9 MB |
| Warm load (repeat run) | 210 ms | 220 ms | 230 ms | 241 ms | 613 ms | 445 ms |
| First working tap | 47 ms | 186 ms | 177 ms | 143 ms | 351 ms | 732 ms |
| Opening the page to Home shown (not ranked) | 163 ms | 214 ms | 218 ms | 223 ms | 446 ms | 1,049 ms |
| Log in to Home / Activity opens | 70 / 56 ms | 61 / 46 ms | 61 / 51 ms | 73 / 52 ms | 82 / 83 ms | 154 / 151 ms |
| Hide amounts: first / settled | 28 / 28 ms | 28 / 28 ms | 27 / 27 ms | 28 / 28 ms | 44 / 44 ms | 22 / 38 ms |
| Filter tap: first / settled | 24 / 24 ms | 23 / 23 ms | 29 / 33 ms | 24 / 24 ms | 43 / 59 ms | 36 / 73 ms |
| Blank fling frames | 13 | 12 | 7 | 12 | 0 | 0 |
| Dropped frames, fling / drag | 0.0 / 0.0 % | 0.0 / 0.0 % | 0.0 / 0.0 % | 0.0 / 0.0 % | 0.0 / 0.2 % | 0.0 / 0.0 % |
| Renderer memory | 375 MB | 347 MB | 350 MB | 380 MB | 479 MB | 438 MB |

- **There are two groups, not six clear places.** The first four swap order when one test is left out, and so do Flutter and Rune.
  No single test moves an app from one group to the other.
- The first four tie on warm load, screen changes, taps and dropped frames. They differ in cold load (1.31 to 1.73 s), first tap,
  blank rows while flinging, and memory.
- **Test 3 is unsteady for Octane.** On TanStack its first working tap was 46, 171, 143, 175 and 46 ms. Counted to Home on screen,
  that build is level with TanStack and One; Octane on its own app layer stays about 50 ms ahead. Ranked that way, Octane's own
  layer and TanStack would tie for first. This reading was made after seeing the data, so it does not change the ranking.
- Flutter and Rune show no blank rows in most or all flings. Their cost is the first visit: 2.0 and 4.9 MB to download.
- **Warm load repeat:** Flutter went from 6,464 to 613 ms. The other five moved by 15 ms or less, and no place changed.

**Against run 9** (5 rounds, the same three builds): cold loads are within 20 ms (TanStack 1,484 to 1,482, One 1,653 to 1,665,
Octane on TanStack 1,714 to 1,730). First working tap rose for TanStack (164 to 186 ms) and One (152 to 177 ms), within the
spread of single rounds. The other tests match.

**Limits:** one Mac with desktop Chrome slowed 4 times, not a phone; a local server with a simulated network; One is one patch
behind (3.32.0). Octane's own app layer has no TanStack router or server functions.

NSH max is not in this run. Its only numbers are one round of run 10 (stopped on purpose; `results/aborted/mac-run10-stopped.jsonl`):
cold load 7,722 ms, warm 305 ms, first working tap 265 ms, Home / Activity 122 / 119 ms, filter tap 54 ms, 3 blank fling frames,
425 MB. That is a first look, not a result.

## Amendment: run 12 (2 January 2027, written before any run 12 data was collected)

- New: TanStack Start on Solid 2 (`apps/tanstack-solid-max`, see its README). At the owner's request run 12 times this build
  alone and compares it with run 11 (an earlier plan, committed the same evening and never run, had two other builds beside it).
- So the comparison is **between two runs**, about two hours apart, not within one shuffled run. Small differences should not be
  read as real.
- The Mac is on battery this time (run 11 was on AC power), low power mode off. Control from the tuning tests, also on battery:
  TanStack max (React) had a first visit of 1,486 ms, against 1,482 ms in run 11.
- The Solid build loads Activity from a separate file and keeps 10 spare list rows; the builds it is compared with do neither
  (4 spare rows, One 16). Scratch timings taken while tuning it are in its README and are not results.
- Method otherwise as in run 11 with the corrected server (304 answers), 5 rounds, seed 20270107, `--method=2`. Run 11's warm load
  is its repeat run. No harness change.

## Amendment: run 11 (2 January 2027, written before any data was collected)

- Six builds: TanStack max, One max, Octane max on TanStack, Octane max on its own app layer, Rune max, Flutter max. NSH max is
  left out at the owner's request: nothing has changed in it since run 10, so its numbers above stay a one-round first look.
- New: Rune max and the restored Octane on TanStack (see their READMEs). Flutter max is timed for the first time.
- One stays on 3.32.0: 3.32.1 came out today and its notes list no web change. Every other framework is on its latest version.
- Method as in run 10 (normal caching headers on cold servers), 5 rounds, seed 20270105, ranking `--method=2`. No harness change
  except the two new entries in `apps.json` and `run.sh`.

## Amendment: warm load repeated (2 January 2027, 18:00 IST, after run 11 and before the repeat)

- **Fault found in run 11, test 2 (warm load).** `serve.mjs` marked some files `no-cache` but had no validator, so it sent them in
  full on every repeat visit instead of answering "304 not modified" as a normal host does. Flutter's engine file
  (`skwasm.wasm`, 1.2 MB) is such a file, so its warm load (6,464 ms) is mostly a second download. The other apps only
  re-sent `index.html` (1 to 5 KB).
- Fix: with caching on, `serve.mjs` now sends an `ETag` and answers 304. Nothing else changes, and first visits are unaffected.
- Repeat: warm load only, all six apps, 5 rounds, seed 20270106, run name `mac-run11-warm`. Its numbers replace test 2 in the
  ranking (`rank_web.py --warm=`). Run 11's own warm numbers stay in its file and are reported next to the new ones.

## Method

| | |
| --- | --- |
| Machine | Apple Silicon Mac, macOS, on AC power, kept awake (`caffeinate`); Docker and other apps quit |
| Browser | Google Chrome 159.0.8154.113 via Playwright 1.66.1 (`--channel chrome`) |
| Device | 393×852 viewport at 3×, touch, mobile; CPU slowed ×4 (Lighthouse's mobile setting) |
| Cold load | Lighthouse mobile network: 150 ms RTT, 1.6 Mbit/s down, 750 kbit/s up; fresh browser, empty cache; normal caching headers since run 10 (`no-store` before) |
| Warm load | Same throttling; servers on port + 100 with `CACHE=1` (`index.html` `no-cache`, other files cacheable for a year); one priming visit, 5 s idle, then measured from `about:blank` |
| First working tap | No network throttling; Log in tapped every 50 ms from navigation until Home shows |
| Taps | 20 × Hide amounts, 20 × filter chips (900 ms apart); timing from Chrome's frame pipeline: input → first presented frame, and → last frame before 250 ms of stillness |
| Scrolling | Touch flings at 3,000 / 8,000 / 15,000 px/s and slow drags on the 10,000-row list |
| Order | 5 rounds; apps shuffled every round, a new recorded seed per run |
| Server | `harness/serve.mjs`: static files, brotli-11 precompressed |

Each app logs `SALDOABENCH welcome_ready`, `home_ready` and `activity_ready`, and the harness records each marker at
the end of the next frame. Every app passed a screenshot walkthrough first (`results/shots/`).

Ranking: `python3 harness/rank_web.py results/<run>.jsonl --method=2` (average place in 8 equally weighted tests; ties when the
medians are within one 60 Hz frame or their spreads overlap).

## Run it

    cd harness && bun install
    OUT=<new name> SEED=<number> screen -dmS web ./run.sh        # the six; APPS="one-max rune-max" for some of them
    node check_app.cjs --url http://127.0.0.1:<port>/ --name <app> --out <dir> --channel chrome   # untimed function check

Write a dated amendment here before collecting data. Builds go to `builds/<app>` (not in git); each app's README has its command.
Flutter max: `apps/flutter-max/build.sh`.
