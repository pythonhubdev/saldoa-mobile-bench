# Saldoa benchmark app: Rune max (web)

The Rune app of the mobile benchmark (`apps/rune`, same screens and data) built for the web. Rune draws everything itself on a
canvas (WebGPU, with its CPU renderer for the first frames); there is no HTML text or CSS layout.

- Rune `dev` 53466eb (2 January 2027; Rune has no releases), Rust 1.99.1, wasm-bindgen 0.2.129. Followed: Rune's `WEB.md` and
  `skills/rune/SKILL.md` at that commit.
- Lean build: default features off, then only what the app uses. `--size --strip-panics`.
- `page.py` writes the page: the wasm, the 16 scripts and Welcome's five fonts are preloaded (Rune's generated page preloads
  nothing). Home's and Activity's other fonts load after the first frame. Fonts are the max builds' subset.
- List: `virtual_rows` with exact heights, memoised rows. `tx.instant()` on taps.

Build: `./build.sh` (writes `web/builds/rune-max`; needs a Rune checkout at the same commit, see `RUNE` in the script).

Fixed before run 11: after a filter change the day headers kept their old totals, because the row cache's version left the total
out. `apps/rune` (Android, iPhone) still has this; the mobile results so far were measured with it.

## Variants tried (2 January 2027, not ranked)

| Build | Wasm, brotli | Result |
| --- | ---: | --- |
| own text, size (**kept**) | 4.55 MB | |
| own text, speed (`opt-level 3`) | 5.33 MB | Home opens 134 ms instead of 160 ms; warm load, taps and memory level; about 4 s more to download |
| browser text (`web-platform-text`), size | 4.25 MB | logo and icons drawn too high |
| browser text, speed | 4.99 MB | same |

Speed against size: 2 rounds, CPU x4, a quick look only.
