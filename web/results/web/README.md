# Saldoa web benchmark (v1)

SPEC2's three screens (Welcome, Home, Activity with 10,000 rows) built in each framework's **web** output, served as
static files and driven in Google Chrome on a Mac. It is the web counterpart of the Android/iOS runs in
`saldoa-mobile-bench` (same SPEC2, same data, same markers, same tap script), measured on 21 December 2026.

## Verdict for picking a framework (web only)

- **Cold first visit:** One (1.9 s to Welcome, 361 KB) and TanStack Start on React (2.1 s, 348 KB) lead clearly.
  TanStack Start on Octane (`.tsrx`) is close behind (2.4 s, 398 KB). NSH needs 7.6 s (Rust) to 10.6 s (TS) before
  first paint, and Rune about 24 s, almost all of it downloading about 4 MB of brotli wasm on the throttled network.
- **Repeat visit (warm):** every framework is between 0.23 and 0.5 s. One, TanStack and Octane about 0.24 s,
  NSH 0.27–0.33 s, Rune about 0.48 s. The cold-load penalty of the wasm frameworks mostly goes away once cached.
- **Once running:** every app answers a tap in a frame or two (first frame 21–26 ms p50) and drops no frames
  scrolling. Rune shows the least missing content while flinging (0 frames). NSH and Rune settle filter-chip
  taps later (p95 145–201 ms), and so does One (258 ms). TanStack and Octane settle in 35–37 ms.
- **Memory:** TanStack is lowest (337 MB renderer), Rune is highest (646 MB, plus 110 MB GPU process).

So for a web surface that is often a first visit (sign-up, shared links), TanStack Start or One. For a logged-in
product people return to, the gap shrinks to tenths of a second and runtime behaviour matters more. Weigh this with
the mobile results, not alone.

## Setup

| | |
| --- | --- |
| Machine | Apple Silicon Mac, macOS, on AC power, kept awake (`caffeinate`); Docker, browsers and other apps quit for the warm pass |
| Browser | Google Chrome 158.0.8127.108 via Playwright 1.66.1 (`--channel chrome`), WebGPU on (`--enable-unsafe-webgpu`) |
| Device | 393×852 viewport at 3×, touch, mobile; CPU slowed ×4 (Lighthouse's mobile setting) |
| Cold load | Lighthouse mobile network: 150 ms RTT, 1.6 Mbit/s down, 750 kbit/s up; server sends `no-store` |
| Warm load | Same throttling; servers on port + 100 with `CACHE=1` (`index.html` `no-cache`, other files cacheable for a year); one priming visit, 5 s idle, then measured from `about:blank` |
| Order | Apps shuffled every round with seed 2112 |
| Server | `harness/serve.mjs`: static files, brotli-11 precompressed before listening |

Each app logs `SALDOABENCH welcome_ready`, `home_ready` and `activity_ready`, and the harness records each marker at
the end of the next frame. Every app passed a screenshot walkthrough first (`results/shots/`): Welcome, Home with
amounts hidden as dots, the Activity list, and the Activity list scrolled.

## Apps and builds

| App | Framework, version | Language | Build |
| --- | --- | --- | --- |
| tanstack | TanStack Start 1.170.1, React 19.3.1, React Compiler 1.0.0, Vite 8.4.4 | TSX | `vite build`, prerendered then hydrated |
| octane-tsrx | TanStack Start via `@octanejs/tanstack-start` 0.2.41, Octane 0.42.0 | `.tsrx` | `vite build`, prerendered then hydrated |
| octane | the same on Octane, written as `.tsx` (run 2 only; dropped after) | TSX | as above |
| one | One CLI 3.15.1, React Compiler on | TSX | `one export` (SSG). Web fixes: viewport meta and `body { margin: 0 }` added |
| nsh | NSH 0.10.1 | TSX | NSH web build |
| nshrust | NSH 0.10.1 | Rust | NSH web build |
| rune | Rune `dev` f8c738f, WebGPU (Apple metal-3, no fallback) | Rust | provided build (matches LLVM `--size` + wasm-opt -Oz) |
| rune-llvm-opt / rune-forge-opt | same Rune rev | Rust | Rune's `web-build.sh --size` with rustc 1.99.1 (LLVM) or Forge v0.2.3, then `wasm-opt -Oz` (binaryen 134) |

Typechecking for the TanStack and Octane apps uses tsrs (`tsrs --noEmit --fast`). It does not change their output.

### Rune: Forge vs LLVM

Same rev, same features, same `web-build.sh` preset (`--size`). The two compilers differ in nothing else.

| Build | Compiler | Cold build | app_bg.wasm raw | brotli-11 | Warm load |
| --- | --- | --- | --- | --- | --- |
| rune-llvm | rustc 1.99.1 (LLVM) | 78 s | 13.90 MB | 4.07 MB | |
| rune-forge | Forge v0.2.3 (stable) | 52 s | 16.07 MB | 4.94 MB | |
| rune-llvm-opt | LLVM + wasm-opt -Oz | | 12.42 MB | about 4.1 MB | 476 ms |
| rune-forge-opt | Forge + wasm-opt -Oz | | 14.88 MB | 4.90 MB | 493 ms |
| rune (provided) | unknown, matches LLVM + wasm-opt | | 12.44 MB | 4.15 MB | |

Forge compiles about 1.5× faster and emits about 20% more wasm after brotli. wasm-opt barely changes brotli size
for either compiler. Rune's `web-build.sh` cannot run wasm-opt on Forge's output, because Forge emits multivalue wasm
and the script does not enable that feature. The `-opt` builds were therefore optimised by hand with Rune's declared
feature set.

## Results

Runs:
- Cold load, interaction, scrolling and memory come from **run 2**: 7 apps × 5 rounds, 35 rows, 0 errors, 42/42 taps everywhere.
- Warm load comes from the **warm pass**: 7 builds × 3 rounds, 21 rows, 0 errors.

Raw rows are in `results/`. Cells: **median** (IQR across rounds).

### Warm load (repeat visit, HTTP and code caches filled) — warm pass

Same throttling. One priming visit, 5 s idle, then measured from about:blank.

| App | welcome_ready ms | FCP ms | LCP ms | KB on the wire | from cache | n |
| --- | --- | --- | --- | --- | --- | --- |
| One | **232** (230–233) | **184** (182–194) | **184** (182–194) | **2.2** (2.2–2.2) | **15** (15–15) | 3 |
| TanStack Start (React) | **232** (227–235) | **188** (186–190) | **188** (186–190) | **1.6** (1.6–1.6) | **8** (8–8) | 3 |
| TanStack Start on Octane (.tsrx) | **246** (239–246) | **196** (190–198) | **196** (190–198) | **1.8** (1.8–1.8) | **8** (8–8) | 3 |
| NSH (Rust) | **267** (266–270) | **272** (272–274) | **272** (272–274) | **0.7** (0.7–0.7) | **4** (4–4) | 3 |
| NSH (TS) | **331** (331–337) | **336** (336–342) | **336** (336–342) | **1.0** (1.0–1.0) | **11** (11–11) | 3 |
| Rune, LLVM --size + wasm-opt | **476** (472–478) | **184** (178–186) | **184** (178–186) | **0.6** (0.6–0.6) | **16** (16–16) | 3 |
| Rune, Forge --size + wasm-opt | **493** (491–494) | **176** (176–186) | **176** (176–186) | **0.6** (0.6–0.6) | **16** (16–16) | 3 |


Cells: **median** (IQR of the per-round values).

### Cold load (first visit, nothing cached) — run 2

Lighthouse mobile network (150 ms RTT, 1.6 Mbit/s down, 750 kbit/s up), CPU ×4.

| App | welcome_ready ms | FCP ms | LCP ms | KB on the wire | requests | n |
| --- | --- | --- | --- | --- | --- | --- |
| One | **1,906** (1,898–1,923) | **440** (432–444) | **644** (636–644) | **361** (361–361) | **17** (17–17) | 5 |
| TanStack Start (React) | **2,121** (2,121–2,125) | **368** (360–368) | **572** (572–580) | **348** (348–348) | **10** (10–10) | 5 |
| TanStack Start on Octane (.tsx) | **2,365** (2,361–2,372) | **364** (356–364) | **584** (580–596) | **397** (397–397) | **10** (10–10) | 5 |
| TanStack Start on Octane (.tsrx) | **2,375** (2,373–2,376) | **364** (364–372) | **580** (580–596) | **398** (398–398) | **10** (10–10) | 5 |
| NSH (Rust) | **7,584** (7,583–7,588) | **7,600** (7,592–7,608) | **7,600** (7,592–7,608) | **1,437** (1,437–1,437) | **7** (7–7) | 5 |
| NSH (TS) | **10,614** (10,612–10,629) | **10,632** (10,628–10,640) | **10,632** (10,628–10,640) | **1,799** (1,799–1,799) | **24** (24–24) | 5 |
| Rune (provided build) | **24,168** (24,158–24,168) | **208** (200–212) | **208** (200–212) | **4,623** (4,623–4,623) | **28** (28–28) | 5 |

### Becoming usable and navigating (ms)

First working tap: no network throttling, Log in tapped every 50 ms from navigation.

| App | first working tap | Log in → Home | tab → Activity | n |
| --- | --- | --- | --- | --- |
| TanStack Start on Octane (.tsrx) | **48** (47–49) | **72** (69–74) | **51** (50–52) | 5 |
| TanStack Start (React) | **168** (48–199) | **60** (56–65) | **44** (44–46) | 5 |
| One | **176** (175–177) | **55** (54–66) | **42** (42–44) | 5 |
| TanStack Start on Octane (.tsx) | **186** (185–188) | **72** (65–73) | **54** (53–54) | 5 |
| NSH (Rust) | **305** (305–329) | **98** (97–101) | **115** (114–116) | 5 |
| NSH (TS) | **419** (417–421) | **113** (112–119) | **118** (116–118) | 5 |
| Rune (provided build) | **914** (909–915) | **126** (123–135) | **159** (156–168) | 5 |

### Taps: input to presented frame (ms)

20 taps each. First: input to the first presented frame. Settle: to the last frame before 250 ms of stillness.

| App | Hide amounts, first p50 | Hide amounts, settle p95 | filter chip, first p50 | filter chip, settle p95 | n |
| --- | --- | --- | --- | --- | --- |
| TanStack Start (React) | **26.1** (26.1–26.4) | **35.2** (33.9–38.4) | **22.3** (22.2–22.4) | **34.5** (34.4–35.2) | 5 |
| TanStack Start on Octane (.tsrx) | **26.4** (26.2–26.5) | **36.0** (33.7–37.7) | **22.9** (22.9–23.2) | **35.7** (35.6–37.9) | 5 |
| TanStack Start on Octane (.tsx) | **26.3** (25.7–26.5) | **39.4** (38.3–40.5) | **21.9** (21.4–22.7) | **37.0** (36.5–37.3) | 5 |
| NSH (Rust) | **22.5** (21.6–22.6) | **24.8** (24.7–28.5) | **34.6** (33.9–35.4) | **52.3** (51.7–53.9) | 5 |
| NSH (TS) | **21.3** (21.2–21.4) | **31.2** (29.1–31.7) | **38.4** (37.4–38.5) | **144.9** (72.0–149.4) | 5 |
| Rune (provided build) | **21.8** (21.5–22.1) | **53.0** (52.5–53.3) | **36.2** (35.5–36.8) | **200.7** (197.2–201.2) | 5 |
| One | **26.2** (26.1–26.2) | **34.6** (34.4–35.3) | **26.2** (25.3–27.1) | **258.1** (257.3–270.1) | 5 |

### Scrolling the 10,000-row Activity list

| App | fling dropped % | fling frames missing content | drag dropped % | drag frames missing content | n |
| --- | --- | --- | --- | --- | --- |
| Rune (provided build) | **0.00** (0.00–0.00) | **0** (0–0) | **0.00** (0.00–0.00) | **0** (0–0) | 5 |
| One | **0.00** (0.00–0.21) | **6** (5–9) | **0.00** (0.00–0.00) | **0** (0–0) | 5 |
| TanStack Start on Octane (.tsrx) | **0.00** (0.00–0.00) | **10** (8–19) | **0.00** (0.00–0.00) | **0** (0–0) | 5 |
| TanStack Start (React) | **0.00** (0.00–0.07) | **12** (6–13) | **0.00** (0.00–0.00) | **0** (0–0) | 5 |
| NSH (Rust) | **0.00** (0.00–0.00) | **14** (8–14) | **0.00** (0.00–0.00) | **0** (0–0) | 5 |
| NSH (TS) | **0.00** (0.00–0.00) | **16** (5–20) | **0.00** (0.00–0.00) | **0** (0–0) | 5 |
| TanStack Start on Octane (.tsx) | **0.00** (0.00–0.00) | **22** (15–28) | **0.00** (0.00–0.00) | **0** (0–0) | 5 |

### Memory after scrolling (MB)

| App | renderer RSS | GPU process RSS | JS heap | n |
| --- | --- | --- | --- | --- |
| TanStack Start (React) | **337** (337–337) | **89** (89–89) | **8** (8–8) | 5 |
| One | **352** (352–353) | **90** (90–90) | **8** (8–9) | 5 |
| TanStack Start on Octane (.tsrx) | **372** (371–372) | **89** (89–90) | **13** (9–19) | 5 |
| TanStack Start on Octane (.tsx) | **374** (373–374) | **89** (89–89) | **14** (8–15) | 5 |
| NSH (Rust) | **407** (407–408) | **89** (89–89) | **3** (3–3) | 5 |
| NSH (TS) | **427** (426–427) | **89** (88–89) | **11** (10–12) | 5 |
| Rune (provided build) | **646** (646–646) | **110** (110–111) | **4** (4–4) | 5 |

Taps matched per app: nsh 42/42, nshrust 42/42, octane 42/42, octane-tsrx 42/42, one 42/42, rune 42/42, tanstack 42/42

Errors: none


## Caveats

- **Run 1** (`results/mac-run1.jsonl`) is discarded. My session ended and stopped it after 3 of 5 rounds. A harness bug
  also missed NSH's markers: NSH logs from a child frame, and NSH Rust passes the marker as the second argument. The
  fix is in `harness/bench.cjs`.
- **Run 2** ran while Docker, a macOS Intelligence service and an orphaned test Chrome left over from run 1 were using
  CPU. App order is shuffled per round and per-round spread stays within about 10 ms on load. The gaps between
  frameworks are far larger, but treat differences of a few ms in the tap tables as ties.
- A clean full re-run of all apps (`results/mac-run3-partial.jsonl`, 1 row) was started and then stopped to save
  time. The warm pass ran on a quiet Mac.
- The `octane` (.tsx) build is in run 2 only. From then on, `.tsrx` is the Octane entry.
- Rune's `fonts/` (WOFF2) were copied into the Forge and LLVM builds as in the provided build. Every web app loads
  the same WOFF2 fonts.

## Reproduce

    cd harness && npm i
    node serve.mjs ../builds/<app> <port>                # cold servers 4101–4111
    CACHE=1 node serve.mjs ../builds/<app> <port + 100>  # warm servers
    WAIT=6000 node shots.cjs http://127.0.0.1:<port>/ <name>
    caffeinate -ims node bench.cjs --apps apps.json --channel chrome --rounds 5 --cpu 4 --seed 2112 --out ../results/<run>.jsonl
    node bench.cjs --apps apps-warm.json --channel chrome --rounds 3 --phases warm --seed 2112 --out ../results/<warm>.jsonl
    python3 report.py ../results/<run>.jsonl
