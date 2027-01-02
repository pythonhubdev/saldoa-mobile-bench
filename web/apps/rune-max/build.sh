#!/bin/sh
# Rune max, web: Rune's size preset without panic text, then our page (preloads) and the max builds' fonts.
# RUNE: a Rune checkout at the rev in Cargo.toml. Needs wasm-bindgen 0.2.129, the rune CLI and wasm-opt.
set -e
cd "$(dirname "$0")"
W=$(cd ../../.. && pwd); RUNE=${RUNE:-$W/scratch/rune-src}; OUT=target/web
export PATH="$W/.toolchains/wasm-bindgen-0.2.129/bin:$W/.toolchains/rune/bin:$PATH"
rm -rf "$OUT"
"$RUNE/scripts/web-build.sh" saldoa-rune --size --strip-panics --out "$OUT"
python3 page.py "$OUT"
mkdir -p ../../builds/rune-max
rsync -a --delete "$OUT/" ../../builds/rune-max/
