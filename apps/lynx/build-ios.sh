#!/usr/bin/env bash
# v3 iOS build: ReactLynx bundle (rspeedy, the same bundle as Android) -> iOS host resources -> unsigned
# device (arm64) Release .app at results/builds/v3/ios/lynx.app. Pass --sim for a simulator build instead.
set -e
cd "$(dirname "$0")"
export LANG=en_US.UTF-8
# `bun --bun`: run rspeedy on Bun's runtime, which loads lynx.config.ts itself (rspeedy's Node path needs the
# `typescript` package, no longer in package.json).
(cd js && bun install --frozen-lockfile && bun --bun run build)
mkdir -p ios/LynxBench/res/fonts
cp js/dist/main.lynx.bundle ios/LynxBench/res/main.lynx.bundle
cp ../../assets/fonts/*.ttf ios/LynxBench/res/fonts/
(cd ios && pod install)
if [ "$1" = "--sim" ]; then
  (cd ios && xcodebuild -workspace LynxBench.xcworkspace -scheme LynxBench -configuration Release \
    -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' ARCHS=arm64 ONLY_ACTIVE_ARCH=NO \
    -derivedDataPath build/dd-sim -quiet build)
  echo "ios/build/dd-sim/Build/Products/Release-iphonesimulator/lynx.app"
  exit 0
fi
(cd ios && xcodebuild -workspace LynxBench.xcworkspace -scheme LynxBench -configuration Release \
  -sdk iphoneos -destination 'generic/platform=iOS' ARCHS=arm64 ONLY_ACTIVE_ARCH=NO CODE_SIGNING_ALLOWED=NO \
  -derivedDataPath build/dd-device -quiet build)
mkdir -p ../../results/builds/v3/ios
rm -rf ../../results/builds/v3/ios/lynx.app
cp -R ios/build/dd-device/Build/Products/Release-iphoneos/lynx.app ../../results/builds/v3/ios/lynx.app
