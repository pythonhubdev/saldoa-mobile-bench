#!/bin/bash
# Release builds: ./build.sh android | ios
set -euo pipefail
cd "$(dirname "$0")"
cargo run --bin whisker-config --features whisker-config -- "$1"
if [ "$1" = android ]; then
  cd gen/android && WHISKER_ANDROID_KEYSTORE="$HOME/.android/debug.keystore" WHISKER_ANDROID_KEYSTORE_PASSWORD=android \
    WHISKER_ANDROID_KEY_ALIAS=androiddebugkey WHISKER_ANDROID_KEY_PASSWORD=android ./gradlew :app:assembleRelease
else
  xcodebuild -project gen/ios/*.xcodeproj -scheme SaldoaWhisker -configuration Release \
    -destination 'generic/platform=iOS Simulator' -derivedDataPath build/sim \
    -skipPackagePluginValidation -skipMacroValidation ARCHS=arm64 build
fi
