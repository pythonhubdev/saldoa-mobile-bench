#!/bin/bash
# Unsigned iPhone (device) release builds of the v3 apps, each with its framework's own iOS command; then
# tools/build/sign.sh signs each one for the phone. Logs: $LOGS (default $B/../logs/ios-build).
# Usage: tools/build/ios_device_v3.sh [app ...]   (Lynx and Rune: see their READMEs)
B=$(cd "$(dirname "$0")/../.." && pwd); T=$B/.toolchains; LOGS=${LOGS:-$B/../logs/ios-build}; mkdir -p "$LOGS"
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
SDK=$(xcrun --sdk iphoneos --show-sdk-path)
export BINDGEN_EXTRA_CLANG_ARGS_aarch64_apple_ios="-isysroot $SDK" XDG_CONFIG_HOME=$HOME/.config
export NSH_HOME=$T/nsh-0.12.0; NSH=$NSH_HOME/bin/nsh
NS=(CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO)
run() { n=$1; shift; if "$@" > "$LOGS/dev-$n.log" 2>&1; then echo "ok $n $(date +%H:%M)"; else echo "FAIL $n"; tail -5 "$LOGS/dev-$n.log"; return 1; fi; }
apps=${*:-flutter dartnative reactnative loom nitroui one nsh nshrust whisker}
for a in $apps; do case $a in
  flutter) (cd $B/apps/flutter && run flutter flutter build ios --release --no-codesign) ;;
  dartnative) (cd $B/apps/dartnative && run dartnative $HOME/zero/bin/dn build ios --release --no-codesign) ;;
  reactnative|loom) (cd $B/apps/$a && run $a-install bun install --frozen-lockfile && cd ios && run $a-pods pod install && \
      run $a xcodebuild -workspace SaldoaBench.xcworkspace -scheme SaldoaBench -configuration Release -sdk iphoneos \
      -destination 'generic/platform=iOS' -derivedDataPath build/dev "${NS[@]}" build) ;;
  nitroui) (cd $B/apps/nitroui && run nitroui-install bun install --frozen-lockfile && run nitroui xcodebuild \
      -project ios/NitroUI.xcodeproj -scheme NitroUI -configuration Release -sdk iphoneos -destination 'generic/platform=iOS' \
      -derivedDataPath .nitro/dev "${NS[@]}" build) ;;
  one) (cd $B/apps/one && run one $T/one/bin/one build --target ios) ;;
  nsh) (cd $B/apps/nsh && run nsh $NSH package . --target ios) ;;
  nshrust) (cd $B/apps/nsh-rust && run nshrust $NSH package . --target ios) ;;
  whisker) (cd $B/apps/whisker && run whisker-config cargo run --bin whisker-config --features whisker-config -- ios && run whisker \
      xcodebuild -project gen/ios/SaldoaWhisker.xcodeproj -scheme SaldoaWhisker -configuration Release -sdk iphoneos \
      -destination 'generic/platform=iOS' -derivedDataPath build/dev -skipPackagePluginValidation -skipMacroValidation ARCHS=arm64 "${NS[@]}" build) ;;
esac; done
