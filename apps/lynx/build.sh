#!/bin/sh
# v3 build: ReactLynx bundle (rspeedy) -> Android host assets -> release APK (R8, arm64-v8a).
set -e
cd "$(dirname "$0")"
(cd js && bun install --frozen-lockfile && bun --bun run build)
cp js/dist/main.lynx.bundle android/app/src/main/assets/main.lynx.bundle
mkdir -p android/app/src/main/assets/fonts && cp ../../assets/fonts/*.ttf android/app/src/main/assets/fonts/
(cd android && ./gradlew --no-daemon -q :app:assembleRelease)
mkdir -p ../../results/builds/v3
cp android/app/build/outputs/apk/release/app-release.apk ../../results/builds/v3/lynx.apk
echo "results/builds/v3/lynx.apk"
