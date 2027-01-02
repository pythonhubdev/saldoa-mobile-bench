# Saldoa web benchmark: one max build per framework

SPEC2's three screens (Welcome, Home, Activity with 10,000 rows), served as static files and driven in Google Chrome on a Mac.
Each framework has one app here, its fastest build. Older versions and runs are in [HISTORY.md](HISTORY.md).

| App | Framework | Status |
| --- | --- | --- |
| `apps/tanstack-max` | TanStack Start 1.170 (React 19.3.1, React Compiler) | measured, run 9 |
| `apps/one-max` | One 3.32.0 | measured, run 9 |
| `apps/octane-app-max` | Octane 0.46.1 on its own app layer | 1 round only (run 10, stopped) |
| `apps/nsh-max` | NSH 0.12.0, TSX | 1 round only (run 10, stopped) |
| `apps/flutter-max` | Flutter 3.50.4, WebAssembly | function check only, not measured |
| `apps/octane-tanstack-max` | Octane 0.46.1 on TanStack Start | measured, run 9 (as `octane-tsrx-max`) |
| `apps/rune-max` | Rune 53466eb, Rust and WebAssembly | new, not measured |

Octane has two builds on purpose: the same app code on TanStack Start, and on Octane's own app layer, which loads faster but has
no TanStack router or server functions.

## Latest numbers

| | TanStack max | One max | Octane max | NSH max |
| --- | ---: | ---: | ---: | ---: |
| Rounds | 5 | 5 | **1** | **1** |
| Cold load: Welcome ready | 1,484 ms | 1,653 ms | 1,301 ms | 7,722 ms |
| Warm load: Welcome ready | 219 ms | 233 ms | 210 ms | 305 ms |
| First working tap | 164 ms | 152 ms | 156 ms | 265 ms |
| Log in to Home / Activity opens | 60 / 46 ms | 65 / 51 ms | 84 / 54 ms | 122 / 119 ms |
| Filter tap, settled | 23 ms | 31 ms | 23 ms | 54 ms |
| Blank fling frames | 12 | 9 | 18 | 3 |
| Renderer memory | 348 MB | 351 MB | 375 MB | 425 MB |

**There is no ranking of these builds yet.** TanStack and One come from run 9; Octane and NSH from the single finished round of
run 10, which was stopped on purpose at 01:47 IST on 2 January 2027 (second round unfinished, its partial data not written).
Run 9 and run 10 also differ in the cold servers' caching header (see the run 10 amendment in HISTORY.md). One round is a first
look, not a result. Data: `results/mac-run9.jsonl`, `results/aborted/mac-run10-stopped.jsonl`.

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
