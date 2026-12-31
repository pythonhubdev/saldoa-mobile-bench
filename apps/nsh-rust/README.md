# Saldoa benchmark app: NSH (Rust)

SPEC2.md in NSH (longbridge/nsh), the whole app written in Rust (`src/lib.rs`, `src/data.rs`; `nsh.json` `"root"`).

## NSH 0.12.0 (31 December 2026, before Android run 6)

NSH **0.11.1 → 0.12.0** (7b4d3a7), CLI in this clone's `.toolchains/nsh-0.12.0`. `nsh-core = "0.12.0"` (lock: nsh-core, nsh-macros 0.12.0). It has a long list of behaviour
changes (github.com/longbridge/nsh releases, v0.12.0). Those that could touch this app: percentages and `aspectRatio` in
content-sized boxes, exact `lineHeight` on iOS for fonts with a line gap, the default spring ending at 701 ms instead of
531 ms, and the borders of a `List` taking room. No app code changed.

## Run 5 update (26 December 2026, evening)

- NSH **0.11.0 → 0.11.1**: `nsh-core = "0.11.1"` (lock: nsh-core, nsh-macros 0.11.1; read-fonts 0.47.0 and skrifa
  0.50.0 come with it) and the 0.11.1 CLI. Changes as in apps/nsh/README.md.

## Weekend update (26 December 2026)

- NSH **0.10.1 → 0.11.0**: `nsh-core = "0.11.0"` (lock: nsh-core, nsh-macros 0.11.0, taffy 0.17.0) and the 0.11.0 CLI.
  Changes as in apps/nsh/README.md. Icon font fixed.

## v3

- NSH **0.10.1** (b799cb0): `nsh-core = "0.10.1"` and the 0.10.1 CLI in `~/.nsh-0.10.1`.
- Build (release, arm64-v8a; the app crate is compiled with the runtime into `libnsh.so`):

      cd apps/nsh-rust
      ANDROID_HOME=$HOME/Library/Android/sdk ~/.nsh-0.10.1/bin/nsh package . --target android --abi arm64-v8a
      cp ".nsh/out/Saldoa NSH Rust.apk" ../../results/builds/v3/nshrust.apk

  Application id `in.saldoa.bench.nshrust`, debug key. `Cargo.toml` sets the release profile NSH builds its own
  runtimes with (`opt-level = 3`, `lto = "fat"`, `codegen-units = 1`, from longbridge/nsh's workspace Cargo.toml).
- Performance docs applied (nsh.dev/docs/performance, nsh.dev/docs/lists):
  - Rust app ("the fastest way to write an app": no JS at all).
  - Activity uses `list(count, row)` with `estimated_item_size(65)` and `key_at`.
  - One `computed` of the cell's item per cell, read by every binding in the row (v2 cloned the item in each binding).
  - The row's branch is a `when(..).otherwise(..)` on the item's kind, made again only when the kind changes.
- Sparkline: drawn on NSH's canvas (as the TSX app does), now sized from `on_layout` (v2 used `w_full` plus negative
  margins and a width computed from the window, which left the line about 7 dp short of the card's right edge).
- Bench sentinel: the list background is `#FF00FF`; every item is wrapped in a full-width bg View; the footer is bg.
