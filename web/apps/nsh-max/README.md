# Saldoa benchmark app: NSH max (TypeScript, web)

SPEC2.md in NSH 0.12.0 (TSX), set up for the smallest first visit. Build: `./build.sh` → `builds/nsh-max`.

- **Fonts**: the other max builds' subset fonts (as TTF, which NSH reads without loading its WOFF decoder).
- **Screens as a chunk**: `App.tsx` holds Welcome; `Screens.tsx` holds Home and Activity, the four fonts only they use, and
  the text field. NSH downloads every font the entry imports before its first frame, so a chunk is how it loads only the
  fonts on screen, as browsers do for the other builds. The chunk downloads right after Welcome's first frame.
- **Start-up scripts preloaded** (`preload.py`): NSH asks for about ten small scripts one after another once its wasm is in.
  `modulepreload` links fetch them beside the wasm. This needs normal caching headers (see results/web/README.md).
- Tried and dropped: `wasm-opt -Oz` (raw 17% smaller, but 5% larger after brotli) and no `keyExtractor` (no change).

## List changes tried and dropped (2 January 2027)

From nsh.dev/docs/performance and nsh.dev/docs/lists, TSX only. 6 shuffled rounds of 28 filter taps each, CPU x4, seed 20270104,
24 of 24 runs without errors (`results/diag-nsh-list-changes.jsonl`; not a ranked run). Each build includes the changes above it.

| Build | Filter tap, first frame | Settled | Activity opens |
| --- | ---: | ---: | ---: |
| Now (`base`) | 42.0 ms | 56.3 ms | 130 ms |
| + unchanged row objects reused between filters (`v1`) | 41.7 ms | 58.0 ms | 137 ms |
| + each filter's list worked out once (`v2`) | 41.8 ms | 54.1 ms | 138 ms |
| + card styles set only when a row's place changes (`v3`) | 39.4 ms | 53.1 ms | 132 ms |

All differences are far below one 60 Hz frame (16.7 ms), so they tie, and the app stays as it was. NSH sends the same number of
updates with and without reused objects. What makes "Money in" and "To review" settle later is a second pass: the list first
mounts too few rows, then adds the missing ones. `estimatedItemSize` of 58, 52 and 44 (now 65) did not remove it, and
`List` has no option for extra rows. A first `v3` showed stale rows after a filter change (a `computed` read `tx.income` of a row
that had become a header); only the pixel comparison caught it, and it was fixed before timing.
