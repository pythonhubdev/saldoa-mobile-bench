# Web benchmark history

Every earlier write-up, as it was written; the current state is in [README.md](README.md). On 2 January 2027 the apps, builds,
run scripts and screenshots that are not max builds were removed (TanStack Start, One, NSH and Flutter as built; the Octane
ports on TanStack Start; NSH in Rust; Rune). Their source is in git history (commit cd6ebfa); their raw results are still in
`results/`. Paths below to removed files no longer exist.

# Saldoa web benchmark (v1): TypeScript frameworks

SPEC2's three screens (Welcome, Home, Activity with 10,000 rows), built in each framework's **web** output, served
as static files and driven in Google Chrome on a Mac. Same SPEC2, data, markers and tap script as the Android/iOS
runs in `saldoa-mobile-bench`. Measured on 21 December 2026.

The final comparison is **TypeScript only**: TanStack Start (React), TanStack Start on Octane (`.tsrx`), One and
NSH (TS). Rust-based options (NSH Rust, Rune) were measured earlier and are summarised in the appendix. They are out
of scope because the web app should be written in TypeScript.

**Latest results: [run 9, 2 January 2027](#run-9-results-optimised-max-builds-2-january-2027-00100104-ist)** (the three max builds) and [run 8, 1 January 2027](#round-3-results-run-8-1-january-2027-21192329-ist) (all seven). Older runs are kept below as they were written.

## Verdict (web): run 6, latest versions (22 December)

Run 6 (22 December, 16:45–18:09 IST) used One 3.19.0, octane 0.43.1 and @vitejs/plugin-react 6.4.0; every other package was already at its latest version in run 5. All 7 builds ran in one session: 5 rounds, seed 2112, 35/35 rows, 42/42 taps, 0 errors. Data: `results/mac-run6.jsonl`. Run 5 (One 3.18.1, octane 0.43.0) is kept as `results/mac-run5.jsonl`. Every median in run 6 is within run-to-run noise of run 5, so the One and Octane updates made no measurable difference. TanStack and NSH rebuilt to identical file hashes.

| | TanStack Start (React) | Octane (.tsrx) | One | NSH (TS) |
| --- | --- | --- | --- | --- |
| Cold first visit (Welcome ready) | 2.13 s · 356 KB | 2.39 s · 408 KB | **1.92 s** · 370 KB | 10.64 s · 1.84 MB |
| Cold, max build (subset fonts) | **1.49 s** · 219 KB | 1.73 s · 271 KB | 1.53 s · 232 KB | not rebuilt |
| Warm repeat visit | 236 ms | 249 ms | 237 ms | 342 ms |
| First working tap | 174 ms | 187 ms | 176 ms | 422 ms |
| Filter tap settles (p50 / p95) | 23 / 35 ms | 23 / 36 ms | 40 / 50 ms | 56 / 78 ms |
| Scroll: dropped frames | 0 | 0 | 0 | 0 |
| Fling frames missing content | 26 | 26 | **9** | 14 |
| Renderer memory | **342 MB** | 372 MB | 349 MB | 426 MB |

**Ranking** (average place in 8 tests, the mobile bench's method):
- As built: One (1.25) and TanStack Start (1.25) tie for first. Octane is third (1.62) and NSH (TS) fourth (3.06).
- Max builds: TanStack Start max (1.06), One max (1.38), Octane max (1.56), NSH (TS) (3.06). Every place is clear.
- All 7 builds: TanStack Start max is first (1.12, first whichever test is dropped). One max, TanStack, Octane max, One and Octane form one group behind it (1.50–2.25), and NSH (TS) is last (5.12).

| App | Average place | Place range (drop one test) | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TanStack Start max | 1.12 | 1–1 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 2.0 | 1.0 | 1.0 |
| One max | 1.50 | 2–3 | 2.0 | 1.0 | 1.0 | 1.0 | 3.0 | 1.0 | 1.0 | 2.0 |
| TanStack Start | 1.75 | 2–5 | 5.0 | 1.0 | 1.0 | 1.0 | 1.0 | 2.0 | 1.0 | 2.0 |
| Octane .tsrx max | 1.88 | 2–5 | 3.0 | 1.0 | 1.0 | 1.0 | 1.0 | 2.0 | 1.0 | 5.0 |
| One | 2.00 | 3–6 | 4.0 | 1.0 | 1.0 | 1.0 | 3.0 | 1.0 | 1.0 | 4.0 |
| Octane .tsrx | 2.25 | 4–6 | 6.0 | 1.0 | 1.0 | 1.0 | 1.0 | 2.0 | 1.0 | 5.0 |
| NSH (TS) | 5.12 | 7–7 | 7.0 | 7.0 | 7.0 | 7.0 | 3.0 | 2.0 | 1.0 | 7.0 |

For Saldoa's web and marketing app, **TanStack Start (React)** remains the pick. With the font subset it is first in every test or tied for first. As built it ties One, has the lowest memory and the steadiest taps. **One** is a close second everywhere. It is the only option here that also builds native apps from the same code, so its mobile results decide whether that matters.


## Amendment for round 2 (27 December 2026, written before measuring)

Round 2 is run 7: all 7 builds, 5 rounds, seed 2112, the same Mac, Chrome and settings as run 6. Changes from round 1:

1. **Test 6 is now blank rows, by the magenta sentinel** (as in the mobile method). It replaces Chrome's
   missing-content flag, which is still recorded and shown but not ranked: that flag misses a virtual list that has not
   rendered its rows yet. Every Activity list paints `#FF00FF` behind its rows. After the traced scrolls and the memory
   reading, `bench.cjs --blank 1` repeats the same flings (3,000 / 8,000 / 15,000 px/s, 4 each) and 4 slow drags,
   recorded with Chrome's screencast (JPEG, 393×852). `harness/blank_frames.py` counts frames where magenta
   (R>200, G<90, B>200) covers more than 1% of the screen. Ranked on blank fling frames and blank drag frames.
   Check before the run: a control build with its rows hidden was blank in every frame (2,041/2,041), and every real
   build read 0 on drags and at rest. The pass runs after the traced part, so tests 4, 5, 7 and 8 are measured as in round 1.
2. **Test 5 averages first frame and settled for each tap** (eye and chip), as on mobile. In round 1 it ranked settled only.
3. **Initial JS, shown, not ranked**: every JS file that finished loading before `welcome_ready` on the cold load,
   re-fetched off the clock and gzipped at level 9 (`initial_js_gzip`), so every build is sized the same way whatever
   the server sends. Wasm is counted separately (`initial_wasm_gzip`).
4. **Start-up on the cards**: first paint (FCP) is shown, not ranked; Welcome ready is ranked (unchanged), laid out like
   the Android start-up card.

Not added: build time, edit-to-screen, server response time, server memory, CSS or MotionMark checks.
Ranking: `python3 harness/rank_web.py results/mac-run7.jsonl --method=2`. Round 1's ranking is unchanged without the flag.

Versions for round 2 (bun; Vite/Rolldown as before): One CLI 3.26.1, NSH 0.11.1, TanStack Start 1.170.3,
TanStack Router 1.172.1, Octane 0.45.0 (`@octanejs/tanstack-start` 0.2.44, `-router` 0.3.31, `-virtual` 0.1.94),
Vite 8.4.6; max builds on vite-plus 1.12.0 (core 8.4.5000). React 19.3.1 and the rest unchanged.

## Round 2 results: run 7 (27 December, 02:53–05:01 IST)

All 7 builds, 5 rounds, seed 2112: 35/35 rows, 42/42 taps, 0 errors. Data: `results/mac-run7.jsonl`. Screenshots:
`results/shots/*-r7-*.png`. Two tests changed since round 1: **test 6 (blank rows, magenta method)** and **test 5
(tap first frame and settled averaged)**. Everything else is measured as in round 1; the top of the order is the same as
in run 6.

| | TanStack Start | TanStack max | Octane .tsrx | Octane max | One | One max | NSH (TS) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| First paint (FCP), shown | 364 ms | 372 ms | 352 ms | 364 ms | 440 ms | 440 ms | 10,464 ms |
| Welcome ready, ranked | 2,120 ms | **1,487 ms** | 2,371 ms | 1,719 ms | 1,904 ms | 1,535 ms | 10,451 ms |
| Initial JS, gzip (files), shown | 127 KB (2) | 128 KB (2) | 187 KB (2) | 189 KB (2) | 137 KB (9) | 137 KB (9) | 150 KB (12) + 1.53 MB wasm |
| Chip tap: first / settled p50 | 23.7 / 23.7 | 23.1 / 23.1 | 22.4 / 22.4 | 22.4 / 22.4 | 27.0 / 40.1 | 28.1 / 39.9 | 43.0 / 58.3 |
| Blank fling frames (of ~1,780) | 12 | 15 | 16 | 13 | **559** | **551** | 7 |
| Largest blank area in a frame | 16% | 21% | 16% | 17% | 51% | 58% | 12% |
| Blank drag frames | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Chrome missing-content flag (round 1's test 6), shown | 16 | 10 | 10 | 20 | 7 | 8 | 17 |

NSH's first paint is 10–14 ms after its Welcome ready because they are the same frame: NSH draws nothing before
Welcome, so its first paint is the Welcome frame, timed by Chrome when it reaches the screen; Welcome ready is read
in the animation-frame callback just before. Round 1 shows the same gap (12–14 ms in every round).

**What the new blank-row test found.** One's Activity list leaves rows undrawn in about 31% of fling frames (up to
58% of the screen magenta), on both builds. Chrome's missing-content flag, round 1's test 6, does not see this (One
scored best there, 7–8). Every other build shows blank in under 1% of fling frames, and none on slow drags.

**Ranking** (`rank_web.py --method=2`, 8 tests, equal weight):

| App | Average place | Place range (drop one test) | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TanStack Start max | 1.06 | 1–1 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.5 | 1.0 | 1.0 |
| One max | 1.44 | 2–3 | 2.0 | 1.0 | 1.0 | 1.0 | 1.0 | 3.5 | 1.0 | 1.0 |
| Octane .tsrx max | 1.81 | 2–4 | 3.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.5 | 1.0 | 5.0 |
| One | 1.94 | 3–6 | 4.0 | 1.0 | 1.0 | 1.0 | 1.0 | 3.5 | 1.0 | 3.0 |
| TanStack Start | 1.94 | 3–5 | 5.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.5 | 1.0 | 4.0 |
| Octane .tsrx | 2.31 | 5–6 | 6.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.5 | 1.0 | 6.0 |
| NSH (TS) | 4.94 | 7–7 | 7.0 | 7.0 | 7.0 | 7.0 | 2.5 | 1.0 | 1.0 | 7.0 |

- As built: One 1.19, TanStack Start 1.31, Octane 1.75, NSH (TS) 2.97.
- Max builds: TanStack Start max 1.06, One max 1.38, Octane max 1.56, NSH (TS) 2.97.
- Same order as round 1 at the top: TanStack Start max first in every test or tied. The new test 6 costs One a
  place there, and test 5's averaging moves One's chip tap into the tie group (its first frame is close to the rest; it
  settles one frame, about 13 ms, later).

The pick is unchanged: **TanStack Start (React)**, with One close behind. One's blank rows during fast flings are the
one visible quality gap the round-1 method missed.

## Flutter builds (added 1 January 2027; checked, not yet measured)

Two Flutter web builds join the 7, from the mobile bench's Flutter app (`apps/flutter`, the same Dart code, already
written to Flutter's performance pages) with Flutter 3.50.4 stable, the latest on 1 January. Markers come from the
app's existing `debugPrint('SALDOABENCH …')` after a frame, which Flutter web sends to `console.log`; the list keeps
its `#FF00FF` background with opaque rows. Same fonts as the other builds (TTF, which Flutter needs).

- **Flutter** (`apps/flutter`): `flutter build web --release --no-web-resources-cdn`: dart2js with CanvasKit. The one
  change from the plain default is `--no-web-resources-cdn`, so the engine is served from our own server like every
  other build, not from gstatic's CDN. Port 4115.
- **Flutter max** (`apps/flutter-max`, `build.sh`): Flutter's documented web guidance: `--wasm` (skwasm, with the
  dart2js/CanvasKit fallback), `--web-content-hash`, the bootstrap inlined in `index.html`, preloads for the main
  `.mjs`/`.wasm`, `skwasm.js`/`.wasm` and Welcome's two Geist fonts, a CSS shell in Welcome's background colour, and
  the max builds' font subset. Served cross-origin isolated (`COI=1`: COOP same-origin, COEP credentialless) so skwasm
  can run multi-threaded; on the warm server `HASHED=1` makes only content-hashed files immutable. Port 4116.
  No deferred loading: every screen is needed at once, and it doesn't work with `--web-content-hash`.

Harness check (`harness/check_app.cjs`, untimed; results in `results/checks/`, screenshots `results/shots/flutter*-check-*`),
Chrome 159, TanStack as the control: on both Flutter builds the three markers fire, first paint is reported, taps on
Log in, the eye, the tab and all 4 chips land, flings and drags scroll the list, magenta reads 0 at rest and after a
fling, a magenta band laid over the page is counted in every frame, and memory reads. Flutter max runs the Wasm build
(`main.dart.*.wasm` and `skwasm.wasm` load; `main.dart.js` doesn't) and `crossOriginIsolated` is true. Flutter's
self-unregistering service worker causes no reload on first or repeat visits.

Initial download before Welcome, gzip -9 (the harness's own measure; fonts shown separately):

| Build | JS | Wasm (engine + app) | Fonts | Total |
| --- | ---: | ---: | ---: | ---: |
| Flutter | 568 KB | 2,022 KB (CanvasKit) | 667 KB | 3,258 KB |
| Flutter max | 23 KB | 2,060 KB (skwasm 1,508 + app 552) | 330 KB | 2,414 KB |
| TanStack Start (control) | 127 KB | 0 | 233 KB | 360 KB |

Flutter loads every font in its manifest before the first frame, plus a bundled Roboto fallback (87 KB).

## Amendment for round 3 (31 December 2026, 21:50 IST, written before measuring)

Round 3 is run 8: all 7 builds, 5 rounds, round 2's method and ranking (`--method=2`) with no change to the harness's
measures, on the same Mac. Changes from run 7:

- **Versions**: One 3.30.2, NSH 0.12.0, Octane 0.46.0 (`@octanejs/tanstack-start` 0.2.45, `-router` 0.3.32, `-virtual`
  0.1.95), TanStack Virtual 3.15.7, tsrs 7.1.1. TanStack Start 1.170.3, Router 1.172.1, React 19.3.1, Vite 8.4.6 and
  vite-plus 1.12.0 are unchanged. All 7 builds are new; run 7's are kept in `builds/run7`.
- **Order**: a new shuffle seed, 20261231 (run 7: 2112).
- **Browser**: unchanged, Chrome 159.0.8154.113 (as stored in run 7's rows), Playwright 1.66.1. Run script: `harness/run8.sh`.

### Amendment, 1 January 2027, 20:44 IST (written before the trial and before any run-8 data)

Versions were checked again before the trial. Changed: **One 3.30.2 → 3.32.0**, **Octane 0.46.0 → 0.46.1**
(`@octanejs/tanstack-start` 0.2.45 → 0.2.46), tsrs 7.1.1 → 7.1.2. Everything else, NSH 0.12.0 included, had no newer
release. Six builds were made again (all except NSH) and all seven passed the screen check. One's notes list no change to
web lists or start-up. The trial (`trial-web8`, one round) checks the harness and gives the run time. Its numbers are not
used in the results.

## Round 3 results: run 8 (1 January 2027, 21:19–23:29 IST)

All 7 builds, 5 rounds, seed 20261231: 35/35 rows, 42/42 taps in every row, 0 errors, no missing values, no run repeated
or dropped. Same method and ranking as run 7. Data: `results/mac-run8.jsonl`. One round was run first as a trial
(`trial-web8`) and is not used here.

| | TanStack Start | TanStack max | Octane .tsrx | Octane max | One | One max | NSH (TS) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| First paint (FCP), shown | 356 ms | 364 ms | 364 ms | 360 ms | 440 ms | 432 ms | 10,812 ms |
| Welcome ready, ranked | 2,130 ms | **1,480 ms** | 2,370 ms | 1,722 ms | 2,380 ms | 1,720 ms | 10,811 ms |
| Initial JS, gzip (files), shown | 128 KB (2) | 128 KB (2) | 189 KB (2) | 190 KB (2) | 157 KB (13) | 157 KB (13) | 172 KB (12) + 1.60 MB wasm |
| Warm Welcome | 212 ms | 216 ms | 228 ms | 233 ms | 229 ms | 227 ms | 321 ms |
| First working tap | 167 ms | 174 ms | 190 ms | 185 ms | 185 ms | 144 ms | 440 ms |
| Chip tap: first / settled p50 | 23.0 / 23.0 | 23.2 / 23.2 | 23.0 / 23.0 | 23.3 / 23.3 | 26.1 / 42.3 | 25.7 / 41.7 | 42.8 / 54.9 |
| Blank fling frames (of ~1,780) | 9 | 13 | 14 | 9 | **508** | **506** | 7 |
| Largest blank area in a frame | 19% | 17% | 21% | 17% | 50% | 51% | 17% |
| Blank drag frames | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Chrome missing-content flag (round 1's test 6), shown | 15 | 19 | 20 | 19 | 11 | 11 | 18 |
| Renderer memory | 376 MB | 345 MB | 387 MB | 380 MB | 351 MB | 346 MB | 420 MB |

**Ranking** (`rank_web.py --method=2`, 8 tests, equal weight):

| App | Average place (run 7) | Place range (drop one test) | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TanStack Start max | 1.06 (1.06) | 1–1 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.5 | 1.0 | 1.0 |
| One max | 1.56 (1.44) | 2–5 | 2.0 | 1.0 | 1.0 | 1.0 | 2.0 | 3.5 | 1.0 | 1.0 |
| Octane .tsrx max | 1.69 (1.81) | 2–4 | 2.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.5 | 1.0 | 5.0 |
| TanStack Start | 1.81 (1.94) | 3–4 | 4.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.5 | 1.0 | 4.0 |
| Octane .tsrx | 2.19 (2.31) | 4–6 | 5.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.5 | 1.0 | 6.0 |
| One | 2.19 (1.94) | 5–6 | 5.0 | 1.0 | 1.0 | 1.0 | 2.0 | 3.5 | 1.0 | 3.0 |
| NSH (TS) | 4.88 (4.94) | 7–7 | 7.0 | 7.0 | 7.0 | 7.0 | 2.0 | 1.0 | 1.0 | 7.0 |

- As built: TanStack Start 1.19, One 1.50, Octane 1.56, NSH (TS) 2.94. In run 7 One led, 1.19 to 1.31.
- Max builds: TanStack Start max 1.06, One max 1.38, Octane max 1.44, NSH (TS) 3.03.
- Clear places: TanStack Start max is first and NSH last whichever test is dropped. Among the as-built apps, TanStack
  Start is also first whichever test is dropped. The five apps between first and last overlap, so their order is not
  firm. One and Octane as built tie at 2.19.

**What changed since run 7**

- **One's cold load is slower**: 1,904 → 2,380 ms (+25%) as built, 1,535 → 1,720 ms (+12%) in the max build. All five
  rounds of each agree. Both builds were loaded again in one session afterwards (`harness/diag_one_cold.cjs`, 3 loads
  each, `results/diag-one-cold-run8.txt`): the One 3.26.1 build still took 1,901–1,919 ms and the 3.32.0 build
  2,367–2,382 ms, so the cause is the new build and not the Mac. Initial JS grew 15% and is split into 13 files, up from
  9. This server speaks HTTP/1.1, where Chrome opens 6 connections per site, so the extra files queue behind the fonts:
  the largest JS file is requested at about 1.4 s, up from 0.4 s. The max build's fonts are smaller, so it loses less.
  A host with HTTP/2 or HTTP/3 may lose less too. That was not measured.
- **One leaves the tap tie (test 5)** by a small margin. Its chip settled at 39.9–40.1 ms and now at 41.7–42.3 ms. That
  moves its gap to the next app from just under the 16.7 ms tie limit to just over it. Read it as the same behaviour as in run 7.
- **One still draws blank rows on fast flings**: about 28% of frames (run 7: 31%). Every other app is under 1%.
- **NSH 0.12.0**: cold Welcome 10,451 → 10,811 ms (+3%), with 5% more wasm and 15% more JS. Its first working tap went
  from 358 to 440 ms, but run 7's rounds ranged from 276 to 487 ms, so that is not a firm change.
- **Octane 0.46.1 and TanStack**: every timed result is within noise of run 7.
- **Renderer memory is 15–18 MB higher in all 7 apps**, including TanStack Start, whose framework version did not change.
  That points to the Mac and not the frameworks; the cause was not found. Compare memory inside one run only. The order is unchanged.

**Limits of this run**

- One Mac, desktop Chrome with CPU x4 and a simulated slow network; not a phone.
- Blank rows and dropped frames come from scripted flings. Small blank counts (7–14 frames) are not a ranking signal
  by themselves.
- First working tap swings between about 50 and 190 ms for One max and Octane max. Treat those apps as tied.
- The Mac was on AC power with no heat warnings. Docker, ClickUp, Crest and Hermes were closed; a small Hermes helper,
  JetBrains Toolbox, Spaceman and the Claude app stayed open.
- Run 7 and run 8 differ in several packages at once. Only One's cold load was checked old against new in one session.

The pick is unchanged and firmer: **TanStack Start (React)**, now ahead of One as built as well.

## Amendment for run 9 (2 January 2027, 00:06 IST, written before measuring)

Run 9 compares the three max builds only (TanStack Start max, One max, Octane max), after one round of optimising them.
5 rounds, new seed 20270102, same harness, measures, Chrome and ranking (`--method=2`) as run 8, same framework versions.
The as-built apps and NSH are not run again and not changed. Run 8's max builds are kept in `builds/run8`.

Changes to the builds:

- **All three: CSS inside the page** instead of a separate file (One `web.inlineLayoutCSS`; TanStack and Octane
  `server.build.inlineCss`, which TanStack marks experimental). TanStack's page also imports its CSS normally instead of
  linking it by hand, otherwise it was sent twice. Short check before this run (4 loads each, not results): One
  1,717 → 1,655 ms, TanStack 1,485 → 1,474 ms, Octane 1,719 → 1,709 ms.
- **One only: rows kept ready on both sides of the list.** One's web `VirtualList` keeps its `overscan` rows only behind
  the scroll and none ahead, in 3.26.1 and 3.32.0: at rest there are 10 rows with 11 px ready below, whether `overscan`
  is 2, 8 or 32. This is why One went blank in about 28% of fling frames. `apps/one-max` now uses two documented list
  props, `pinnedIndices` and `onScrollOffsetChange`, to keep 16 rows mounted on each side, using the same fixed row
  heights the TanStack and Octane apps give their lists (those keep 4 rows each side and were already under 1% blank).
  8 and 16 rows were tried for one round each (14 and 6 blank frames of about 1,790); 16 was chosen. No other app's list
  was tuned in this step.

So in run 9 "max" no longer means "same app code" for One: its list has about 30 lines more. Places are among three
apps, so they can't be compared with run 8's seven-app places; run 8 is ranked again with `--apps` for the same three.
Tried and not used: One's `skewProtection: false`, `linkPrefetch: false` and `devtools: false` (no change to
JavaScript size; the first also no change to load time), larger `overscan`, `itemType` and `measurement="exact"`
(still 12-31% blank on slow or fast flings).

## Run 9 results: optimised max builds (2 January 2027, 00:10–01:04 IST)

TanStack Start max, One max and Octane max, 5 rounds, seed 20270102: 15/15 rows, 42/42 taps in every row, 0 errors, no
missing values, no run repeated or dropped. Data: `results/mac-run9.jsonl`. Run 8 values are in brackets.

| | TanStack max | One max | Octane max |
| --- | --- | --- | --- |
| First paint (FCP), shown | 208 ms (364) | 220 ms (432) | 200 ms (360) |
| Welcome ready, ranked | **1,484 ms** (1,480) | 1,653 ms (1,720) | 1,714 ms (1,722) |
| Initial JS, gzip (files), shown | 128 KB (2) | 158 KB (13) | 190 KB (2) |
| Warm Welcome | 219 ms (216) | 233 ms (227) | 236 ms (233) |
| First working tap | 164 ms (174) | 152 ms (144) | 171 ms (185) |
| Log in to Home / Activity opens | 60 / 46 ms (54 / 47) | 65 / 51 ms (62 / 45) | 74 / 52 ms (70 / 52) |
| Chip tap: first / settled p50 | 23.5 / 23.5 (23.2 / 23.2) | 28.3 / 31.0 (25.7 / 41.7) | 23.3 / 23.3 (23.3 / 23.3) |
| Blank fling frames (of ~1,785) | 12 (13) | **9** (506) | 14 (9) |
| Largest blank area in a frame | 14% (17%) | 19% (51%) | 19% (17%) |
| Blank drag frames | 0 | 0 | 0 |
| Renderer memory | 348 MB (345) | 351 MB (346) | 379 MB (380) |

**Ranking** (`rank_web.py --method=2`, 8 tests, equal weight; run 8 ranked again for the same three builds):

| App | Run 9 | Run 8, same three | Place range (drop one test) | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TanStack Start max | 1.00 | 1.00 | 1–1 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 |
| One max | 1.25 | 1.31 | 2–2 | 2.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 2.0 |
| Octane .tsrx max | 1.50 | 1.38 | 3–3 | 3.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 3.0 |

- All three places hold whichever test is dropped. In run 8, One max and Octane max swapped places depending on the test.
- Six of the eight tests (2 to 7) are three-way ties. Only cold load and memory separate the builds, and One is just 3 MB
  behind TanStack on memory.
- **Blank rows: One is fixed**, from about 28% of fling frames to 0.5%, level with the other two.
- **First paint is 156–212 ms earlier in all three**, because the page no longer waits for a CSS file. Welcome ready (the
  ranked number, when the page's JavaScript is running) gains 67 ms in One and is within noise in TanStack and Octane.
- **One's filter tap settles 11 ms sooner**, which puts it back in the tie group of test 5.
- **What the list fix costs One**: Activity opens about 6 ms later, a filter's first frame comes about 3 ms later, and
  memory is about 5 MB higher.
- **Scrolling stays smooth**: One presents fewer frames in the trace during flings (2,461 → 2,091). Checked separately
  (`harness/diag_fling_frames.cjs`, `results/diag-fling-frames-run9.txt`): TanStack max and both One max builds put 60
  frames a second on screen in all 6 flings, longest gap 18 ms. The difference is duplicate records per refresh.

Limits: those of run 8, and: One's list has about 30 lines of extra code that the other two don't need; it relies on fixed
row heights. TanStack's inline CSS option is marked experimental. Two WhatsApp helpers and the Claude app stayed open.
The as-built One app still has the blank rows. One's larger JavaScript (13 files) is part of 3.32.0 and was not reduced.

## Builds checked on 2 January 2027 (01:09–01:35 IST): NSH max, Octane options, Flutter (not results)

Exploration with `harness/diag_cold_login.cjs` (bench.cjs's cold load; 1–3 loads each) and `harness/check_app.cjs`. No
number here is ranked.

**NSH max** (`apps/nsh-max`, new; the NSH skill from longbridge/nsh 04b9466 and its docs were read first):

| Step | Cold Welcome | Downloaded by Welcome |
| --- | ---: | ---: |
| NSH as built | 10.80–10.86 s | 1,845 KB |
| + subset fonts | 9.50–9.53 s | 1,576 KB |
| + Home and Activity as a chunk | 8.78–8.82 s | 1,440 KB |
| + start-up scripts preloaded, normal caching headers | **7.71–7.73 s** | 1,440 KB |

- The wasm runtime is 1.2 MB of what is left, and an app in TSX can't make it smaller.
- Cost: someone who taps Log in the moment Welcome appears, on the slow network, waits about 1.2 s for Home instead of
  0.12 s. Home still comes earlier overall (8.9 s after opening against 10.9 s).
- Taps are not faster: a CPU profile puts most of their time in NSH's engine.
- Check: markers, taps, chips, flings, drags and the magenta count work, 0 page errors. Screens at rest differ from `nsh`
  in 0.3–0.4% of pixels (text edges).

**The caching header matters.** The harness's cold servers send `no-store`, so NSH's own frame downloads preloaded scripts
again (8.69 s instead of 7.72 s). Each cold load is a fresh browser with an empty cache, so normal headers (`CACHE=1`) keep it
cold. TanStack max is the same either way (1,482 ms). If NSH max joins a run, all cold servers should send normal headers; that
is a method change and needs its own amendment before measuring.

**Octane options** (prototypes, not added as builds), from octanejs.dev/llms.txt and its docs:

| Octane 0.46.1, same app code | JS gzip | Cold Welcome |
| --- | ---: | ---: |
| Octane max now (TanStack Start on Octane) | 195 KB | 1,705–1,718 ms |
| Octane's own app layer (`octane.config.ts` with a server-rendered route) | 103 KB | 1,456–1,473 ms |
| Octane alone: `@octanejs/vite-plugin`, `octane/static` prerender, `hydrateRoot`, no router | 89 KB | 1,233–1,258 ms |
| The same in strong mode (`.map()` changed to `@for`) | 95 KB | not timed |
| TanStack Start max (React), for scale | 131 KB | 1,469–1,474 ms |

- The router-free build is not like for like with TanStack Start: it has no router or server functions.
- Strong mode changed no tap time. Signals, `octane/data`, workers and `<Hydrate>` don't fit this app's costs: its taps already
  tie for first, and Welcome is all on the first screen.
- The app-layer build requests its CSS again even though it is inlined, which adds about 0.15 s. Not fixed here.

**Flutter** (code and both builds copied from the original web repo): both pass the function check here too, 0 errors.
One cold load each: Flutter 13.4 s (2,530 KB), Flutter max 10.5 s (1,953 KB).

## Amendment for run 10 (2 January 2027, 01:37 IST, written before measuring)

Run 10 measures only the two new builds: **NSH max** (`apps/nsh-max`) and **Octane on its own app layer**
(`apps/octane-app-max`). 5 rounds, seed 20270103; same harness, measures, CPU and network settings and ranking rules as run 9.

- **The older builds are not run again.** NSH max is compared with NSH in run 8, Octane on its app layer with Octane max in
  run 9, and both with TanStack Start max in run 9. These are comparisons between sessions, not within one. TanStack
  Start max, the same framework version in runs 8 and 9, shows how far sessions drift: cold 1,480 and 1,484 ms,
  first tap 174 and 164 ms, Home 54 and 60 ms, memory 345 and 348 MB. Differences of about that size are not counted
  as improvements.
- **Cold servers send normal caching headers** (`CACHE=1`) instead of `no-store`. Each cold load still starts in a fresh browser
  with an empty cache. Without this, NSH's frame downloads its preloaded scripts a second time. One check load per build,
  no-store then normal: NSH 10,854 and 10,624 ms, NSH max 8,738 and 7,730, Octane max 1,705 and 1,728, Octane app layer
  1,295 and 1,319. So NSH max gains about 1 s from the header and its preloads together; the others stay within about
  0.2 s.
- **Octane on its app layer** is a different setup from Octane max: same app code and Octane version, but no TanStack Start. The
  extra stylesheet request found in the prototype is fixed (one CSS file, inside the page), and its three scripts are
  preloaded.

## Setup

| | |
| --- | --- |
| Machine | Apple Silicon Mac, macOS, on AC power, kept awake (`caffeinate`); Docker and other apps quit |
| Browser | Google Chrome 158.0.8127.108 via Playwright 1.66.1 (`--channel chrome`) |
| Device | 393×852 viewport at 3×, touch, mobile; CPU slowed ×4 (Lighthouse's mobile setting) |
| Cold load | Lighthouse mobile network: 150 ms RTT, 1.6 Mbit/s down, 750 kbit/s up; server sends `no-store` |
| Warm load | Same throttling; servers on port + 100 with `CACHE=1` (`index.html` `no-cache`, other files cacheable for a year); one priming visit, 5 s idle, then measured from `about:blank` |
| First working tap | No network throttling; Log in tapped every 50 ms from navigation until Home shows |
| Taps | 20 × Hide amounts, 20 × filter chips (900 ms apart); timing from Chrome's frame pipeline: input → first presented frame, and → last frame before 250 ms of stillness |
| Scrolling | Touch flings at 3,000 / 8,000 / 15,000 px/s and slow drags on the 10,000-row list |
| Order | 5 rounds; apps shuffled every round with seed 2112 |
| Server | `harness/serve.mjs`: static files, brotli-11 precompressed |

Each app logs `SALDOABENCH welcome_ready`, `home_ready` and `activity_ready`, and the harness records each marker at
the end of the next frame. Every app passed a screenshot walkthrough first (`results/shots/`).

## Apps

| App | Framework, version | Build |
| --- | --- | --- |
| TanStack Start (React) | TanStack Start 1.170.1, React 19.3.1, React Compiler 1.0.0, TanStack Virtual 3.15.4, Vite 8.4.4 (run 5: Vite 8.4.5, bun) | `vite build`, prerendered then hydrated |
| TanStack Start on Octane | `@octanejs/tanstack-start` 0.2.41, Octane 0.42.0, `@octanejs/tanstack-virtual` 0.1.91; app in `.tsrx` (run 5: 0.2.42, Octane 0.43.0, 0.1.92, @tsrx/oxc 0.26, bun; run 6: Octane 0.43.1) | `vite build`, prerendered then hydrated |
| One | One CLI 3.15.1 (run 5: 3.18.1; run 6: 3.19.0, the latest), React Compiler on | `one export` (SSG). Web fixes: viewport meta and `body { margin: 0 }` added |
| NSH (TS) | NSH 0.10.1 (latest stable at run 5) | NSH web build |

TanStack and Octane typecheck with tsrs (`tsrs --noEmit --fast`), which does not change their output. All apps load
the same WOFF2 fonts.

## Results: run 3

`results/mac-run3.jsonl`: 4 apps × 5 rounds, 20 rows, 0 errors, 42/42 taps matched in every row. The Mac was quiet
for this run. Cells: **median** (IQR across rounds).


### Cold load (first visit, nothing cached)

Lighthouse mobile network (150 ms RTT, 1.6 Mbit/s down, 750 kbit/s up), CPU ×4.

| App | welcome_ready ms | FCP ms | LCP ms | KB on the wire | requests | n |
| --- | --- | --- | --- | --- | --- | --- |
| One | **1,910** (1,908–1,917) | **436** (432–436) | **648** (644–648) | **361** (361–361) | **17** (17–17) | 5 |
| TanStack Start (React) | **2,129** (2,117–2,132) | **356** (352–364) | **564** (560–576) | **348** (348–348) | **10** (10–10) | 5 |
| TanStack Start on Octane (.tsrx) | **2,380** (2,374–2,380) | **368** (368–368) | **584** (576–584) | **398** (398–398) | **10** (10–10) | 5 |
| NSH (TS) | **10,594** (10,592–10,608) | **10,604** (10,600–10,616) | **10,604** (10,600–10,616) | **1,799** (1,799–1,799) | **24** (24–24) | 5 |

### Warm load (repeat visit, HTTP and code caches filled)

Same throttling. One priming visit, 5 s idle, then measured from about:blank.

| App | welcome_ready ms | FCP ms | LCP ms | KB on the wire | from cache | n |
| --- | --- | --- | --- | --- | --- | --- |
| One | **230** (225–230) | **200** (192–200) | **200** (192–200) | **2.2** (2.2–2.2) | **15** (15–15) | 5 |
| TanStack Start on Octane (.tsrx) | **241** (238–244) | **196** (188–196) | **196** (188–196) | **1.8** (1.8–1.8) | **8** (8–8) | 5 |
| TanStack Start (React) | **242** (239–245) | **196** (192–196) | **196** (192–196) | **1.6** (1.6–1.6) | **8** (8–8) | 5 |
| NSH (TS) | **338** (330–339) | **340** (332–340) | **340** (332–340) | **1.0** (1.0–1.0) | **11** (11–11) | 5 |

### Becoming usable and navigating (ms)

First working tap: no network throttling, Log in tapped every 50 ms from navigation.

| App | first working tap | Log in → Home | tab → Activity | n |
| --- | --- | --- | --- | --- |
| One | **158** (55–169) | **56** (55–56) | **42** (42–42) | 5 |
| TanStack Start (React) | **180** (169–186) | **62** (62–64) | **51** (46–52) | 5 |
| TanStack Start on Octane (.tsrx) | **188** (184–189) | **74** (65–74) | **54** (53–57) | 5 |
| NSH (TS) | **436** (354–438) | **114** (114–124) | **122** (121–135) | 5 |

### Taps: input to presented frame (ms)

20 taps each. First: input to the first presented frame. Settle: to the last frame before 250 ms of stillness.

| App | Hide amounts, first p50 | Hide amounts, settle p95 | filter chip, first p50 | filter chip, settle p95 | n |
| --- | --- | --- | --- | --- | --- |
| TanStack Start on Octane (.tsrx) | **27.3** (27.2–27.4) | **34.8** (34.5–35.9) | **22.9** (22.7–23.2) | **36.5** (35.5–37.2) | 5 |
| TanStack Start (React) | **26.9** (26.8–26.9) | **31.8** (29.5–34.7) | **22.7** (21.8–22.8) | **36.7** (35.5–36.8) | 5 |
| NSH (TS) | **21.8** (21.7–22.0) | **28.0** (24.6–32.7) | **38.1** (37.9–38.9) | **85.9** (74.7–88.8) | 5 |
| One | **27.1** (26.8–27.3) | **32.0** (30.5–32.3) | **25.8** (25.3–26.4) | **257.4** (257.2–258.1) | 5 |

### Scrolling the 10,000-row Activity list

| App | fling dropped % | fling frames missing content | drag dropped % | drag frames missing content | n |
| --- | --- | --- | --- | --- | --- |
| One | **0.00** (0.00–0.00) | **9** (7–10) | **0.00** (0.00–0.00) | **0** (0–0) | 5 |
| NSH (TS) | **0.00** (0.00–0.00) | **18** (12–20) | **0.00** (0.00–0.00) | **0** (0–0) | 5 |
| TanStack Start (React) | **0.00** (0.00–0.04) | **23** (19–30) | **0.00** (0.00–0.00) | **0** (0–0) | 5 |
| TanStack Start on Octane (.tsrx) | **0.00** (0.00–0.00) | **31** (26–33) | **0.00** (0.00–0.00) | **0** (0–0) | 5 |

### Memory after scrolling (MB)

| App | renderer RSS | GPU process RSS | JS heap | n |
| --- | --- | --- | --- | --- |
| TanStack Start (React) | **338** (337–338) | **90** (89–90) | **8** (8–8) | 5 |
| One | **353** (352–353) | **90** (90–90) | **9** (9–9) | 5 |
| TanStack Start on Octane (.tsrx) | **371** (358–371) | **89** (89–89) | **12** (10–20) | 5 |
| NSH (TS) | **428** (426–428) | **89** (89–89) | **11** (10–12) | 5 |

Taps matched per app: nsh 42/42, octane-tsrx 42/42, one 42/42, tanstack 42/42

Errors: none


## Ranking: run 5 (latest versions, one session)

The method is described in the next section. `python3 harness/rank_web.py results/mac-run5.jsonl` reproduces these tables; add `--apps=` to rank a subset.

**All 7 builds**
| App | Average place | Place range (drop one test) | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TanStack Start max | 1.06 | 1–1 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.5 | 1.0 | 1.0 |
| One max | 1.44 | 2–2 | 2.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.5 | 1.0 | 3.0 |
| One | 1.75 | 3–5 | 4.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 4.0 |
| TanStack Start | 1.81 | 3–5 | 5.0 | 1.0 | 1.0 | 1.0 | 1.0 | 2.5 | 1.0 | 2.0 |
| Octane .tsrx max | 1.94 | 4–6 | 3.0 | 1.0 | 1.0 | 1.0 | 1.0 | 2.5 | 1.0 | 5.0 |
| Octane .tsrx | 2.31 | 5–6 | 6.0 | 1.0 | 1.0 | 1.0 | 1.0 | 2.5 | 1.0 | 5.0 |
| NSH (TS) | 4.94 | 7–7 | 7.0 | 7.0 | 7.0 | 7.0 | 1.0 | 2.5 | 1.0 | 7.0 |

**As built**
| App | Average place | Place range (drop one test) | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TanStack Start | 1.19 | 1–2 | 2.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.5 | 1.0 | 1.0 |
| One | 1.25 | 1–2 | 1.0 | 1.0 | 1.0 | 1.0 | 2.0 | 1.0 | 1.0 | 2.0 |
| Octane .tsrx | 1.81 | 3–3 | 3.0 | 1.0 | 3.0 | 1.0 | 1.0 | 1.5 | 1.0 | 3.0 |
| NSH (TS) | 3.06 | 4–4 | 4.0 | 4.0 | 4.0 | 4.0 | 2.0 | 1.5 | 1.0 | 4.0 |

**Max builds** (NSH not rebuilt)
| App | Average place | Place range (drop one test) | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TanStack Start max | 1.00 | 1–1 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 |
| One max | 1.25 | 2–2 | 2.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 2.0 |
| Octane .tsrx max | 1.62 | 3–3 | 3.0 | 1.0 | 1.0 | 1.0 | 1.0 | 2.0 | 1.0 | 3.0 |
| NSH (TS) | 3.00 | 4–4 | 4.0 | 4.0 | 4.0 | 4.0 | 1.0 | 2.0 | 1.0 | 4.0 |

## Ranking on earlier runs (One 3.15.1, older dependencies): method and results

This uses the method of saldoa-mobile-bench `tools/v3/rank3_android.py`, through `harness/rank_web.py`. It was not part of the plan when the runs were made.
- **Place per table:** apps are sorted by median. Neighbours tie when their medians are under one 60 Hz refresh apart (16.7 ms, for times) or their per-round IQRs overlap. Ties chain into groups. An app's place is 1 + the number of apps in strictly better groups.
- **Tests:** 8, each with equal weight. Tests with two tables are averaged first.
  1. cold load
  2. repeat visit
  3. first working tap
  4. screen change (log in → Home, tab → Activity)
  5. tap to settled (eye, filter chip; p50)
  6. missing rows (fling, drag)
  7. dropped frames (fling, drag)
  8. renderer memory
- **Groups:** each test is dropped in turn. Apps whose place ranges overlap form one group.

**As built (run 3, one session).** TanStack Start, One and Octane are one group: their place ranges overlap. NSH (TS) is fourth, and fourth in every drop-one order.

| App | Average place | Place range (drop one test) | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TanStack Start | 1.19 | 1–2 | 2.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.5 | 1.0 | 1.0 |
| One | 1.31 | 1–3 | 1.0 | 1.0 | 1.0 | 1.0 | 2.5 | 1.0 | 1.0 | 2.0 |
| Octane .tsrx | 1.56 | 2–3 | 3.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.5 | 1.0 | 3.0 |
| NSH (TS) | 3.06 | 4–4 | 4.0 | 4.0 | 4.0 | 4.0 | 2.0 | 1.5 | 1.0 | 4.0 |

**Max builds.** NSH (TS) comes from run 3, because it was not rebuilt; the others come from run 4. TanStack Start max is first or tied first in all 8 tests, and first whichever test is dropped. One max and Octane max form the next group.

| App | Average place | Place range (drop one test) | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TanStack Start max | 1.00 | 1–1 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 |
| One max | 1.44 | 2–3 | 2.0 | 1.0 | 1.0 | 1.0 | 2.5 | 1.0 | 1.0 | 2.0 |
| Octane .tsrx max | 1.50 | 2–3 | 3.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 1.0 | 3.0 |
| NSH (TS) | 3.00 | 4–4 | 4.0 | 4.0 | 4.0 | 4.0 | 2.0 | 1.0 | 1.0 | 4.0 |

Tests 6 and 7 barely separate the apps: no app dropped a frame, and no app left rows missing while dragging. On mobile, drag lag was a test of its own; here the repeat visit takes its place.

## Max-optimised builds (run 4: original vs max)

Same apps, same screens (screenshots in `results/shots/*-max-*`). What "max" means:

- **Install and toolchain**: bun install; Vite+ core (`vite` → `@voidzero-dev/vite-plus-core` 8.4.0, Rolldown) for TanStack and Octane, like saldoa-marketing; tsrs type check before the build. One is built with its own CLI (`one export`).
- **Build settings** (TanStack, Octane): an es2024 / Chrome 120 / Safari 17.4 / Firefox 125 target, Lightning CSS minification, no modulepreload polyfill. These change JS size by under 0.1%: Rolldown was already minifying, and the bundle is mostly react-dom (55 KB brotli), router (25 KB), virtual list (11 KB) and seroval (10 KB).
- **Fonts**: this is where the gain is. The 8 text fonts are subset (pyftsubset, all layout features kept) to Latin, Latin-1, general punctuation, arrows, − and ₹, with a matching `unicode-range`. Each font drops 55–60% (Source Serif 82 → 32 KB, Geist 45 → 21 KB). The icon font is untouched.
- **Tried and dropped**: One's `hydrate: 'load'` and `inlineLayoutCSS`. Neither changed load time.
- **Not applicable**: Bun AOT (`bun compile`) compiles server code into a native executable. It does not produce browser code, so it doesn't change a static client page. It is a candidate for Saldoa's servers, which need a separate server benchmark.

Results are medians of 5 rounds, with the same throttled phone setup as run 3. All runs had 42/42 taps and 0 errors. Data: `results/mac-max1.jsonl` and `results/mac-max2.jsonl`.

| App | Cold load to Welcome (ms) | Bytes | Warm (ms) | Log in → Home (ms) | Chip settle p95 (ms) | Memory (MB) |
|---|---:|---:|---:|---:|---:|---:|
| TanStack Start | 2,125 | 356 KB | 235 | 58.5 | 36.0 | 339 |
| **TanStack Start max** | **1,473** (−31%) | **219 KB** | 243 | 58.5 | 36.2 | 336 |
| Octane .tsrx | 2,386 | 407 KB | 246 | 76.0 | 35.6 | 371 |
| **Octane .tsrx max** | **1,714** (−28%) | **269 KB** | 251 | 69.5 | 39.0 | 369 |
| One | 1,908 | 370 KB | 228 | 55.2 | 258.3 | 353 |
| **One max** | **1,538** (−19%) | **232 KB** | 229 | 57.9 | 258.9 | 348 |

- Only the first load changes. Warm loads, taps, scrolling and memory are within noise, because the app code is the same.
- First tap: Octane's original shows 48 ms in 3 of 5 rounds and about 190 ms in the other 2. In the 48 ms rounds, Home appeared about 142 ms after the tap. Tap plus Home comes to about 190 ms in every round, for both builds. The difference is where the harness sees the first working tap, not a speed difference.
- One loads fastest without the font fix and keeps its 258 ms chip settle after it. Fonts don't help that: it comes from how One updates the list.
- After the fix, the order is TanStack max 1.47 s, One max 1.54 s, Octane max 1.71 s.
- For Saldoa, the font subset is worth more than any choice between these frameworks. For Indian scripts, add per-script font files with their own `unicode-range`; the browser downloads them only on pages that use them.

## Appendix: options measured earlier, now out of scope

From run 2 (`results/mac-run2.jsonl`, 7 apps × 5 rounds) and the warm pass (`results/mac-warm1.jsonl`, 3 rounds).
Run 2's numbers for the four apps above match run 3 within a few percent.

| App | Language | Cold Welcome ready | Warm | First working tap | Filter settle p95 | Renderer memory |
| --- | --- | --- | --- | --- | --- | --- |
| NSH (Rust) | Rust | 7.58 s · 1.4 MB | 267 ms | 305 ms | 52 ms | 407 MB |
| Rune (provided build) | Rust | 24.2 s · 4.6 MB | – | 914 ms | 201 ms | 646 MB |
| Rune, LLVM + wasm-opt | Rust | – | 476 ms | – | – | – |
| Rune, Forge + wasm-opt | Rust | – | 493 ms | – | – | – |
| TanStack Start on Octane (.tsx) | TSX | 2.37 s · 397 KB | – | 186 ms | 37 ms | 374 MB |

Rune's cold time is almost all download (about 4 MB brotli wasm at 1.6 Mbit/s). Cached, it opens in about 0.5 s,
and it had the smoothest flings. Forge v0.2.3 compiled Rune about 1.5× faster than rustc/LLVM (52 s vs 78 s) but
produced about 20% more wasm after brotli (4.94 vs 4.07 MB). Rune's `web-build.sh` cannot run wasm-opt on Forge's
output (multivalue not enabled), so it was run by hand.

## Caveats

- Run 1 was discarded (stopped after 3 rounds; a harness bug missed NSH's markers, fixed in `harness/bench.cjs`).
  Run 2 ran with background load (Docker, an orphaned test Chrome). Aborted starts of run 3 are in `results/aborted/`.
- First working tap for One and TanStack has a wide IQR (One 55–169 ms). In some rounds the prerendered Log in button
  already works on the first tap. Treat them as tied.
- Differences of a few ms in the tap tables are within noise; settle p95 differences of 50 ms or more are not.

## Reproduce

    cd harness && npm i
    node serve.mjs ../builds/<app> <port>                # cold servers (4101 tanstack, 4102 nsh, 4104 octane-tsrx, 4107 one)
    CACHE=1 node serve.mjs ../builds/<app> <port + 100>  # warm servers
    WAIT=6000 node shots.cjs http://127.0.0.1:<port>/ <name>
    caffeinate -ims node bench.cjs --apps apps-run3.json --channel chrome --rounds 5 --cpu 4 --seed 2112 --out ../results/mac-run3.jsonl
    python3 report.py ../results/mac-run3.jsonl
