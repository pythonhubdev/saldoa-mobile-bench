#!/usr/bin/env bash
# v3 iOS build: Rune's own scripts/ios-app (standalone UIKit shell, rune::run) -> unsigned device (arm64)
# release .app at results/builds/v3/ios/rune.app. Pass --sim for a simulator (aarch64-apple-ios-sim) build.
set -e
cd "$(dirname "$0")"
RUNE="${RUNE_CHECKOUT:-$HOME/.cargo/git/checkouts/rune-c9b805e9ed8a3730/fe9b5cf}"   # Rune at the Cargo.toml rev
[ -x "$RUNE/scripts/ios-app" ] || { cargo fetch >/dev/null; }
export CARGO_TARGET_DIR="$PWD/target"   # else ios-app builds into the Rune checkout
TARGET=device; [ "$1" = "--sim" ] && TARGET=sim
"$RUNE/scripts/ios-app" --manifest-path "$PWD/Cargo.toml" -p saldoa-rune --bin saldoa-rune --name rune \
  --info-plist ios/Info.plist --target "$TARGET" --release --out "$PWD/target/ios-out/$TARGET" \
  $([ "$TARGET" = device ] && echo --no-sign)
if [ "$TARGET" = device ]; then
  mkdir -p ../../results/builds/v3/ios
  rm -rf ../../results/builds/v3/ios/rune.app
  cp -R target/ios-out/device/rune.app ../../results/builds/v3/ios/rune.app
fi
