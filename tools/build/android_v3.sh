#!/bin/bash
# Release Android builds (arm64-v8a) of the v3 apps, each with its framework's own command (see each app's README),
# copied to results/builds/v3/<app>.apk. Logs: $LOGS (default $B/../logs/android-build).
# Usage: tools/build/android_v3.sh [app ...]
B=$(cd "$(dirname "$0")/../.." && pwd); T=$B/.toolchains; O=$B/results/builds/v3; LOGS=${LOGS:-$B/../logs/android-build}
mkdir -p "$LOGS" "$O"; export ANDROID_HOME=$HOME/Library/Android/sdk XDG_CONFIG_HOME=$HOME/.config LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
export NSH_HOME=$T/nsh-0.12.0; NSH=$NSH_HOME/bin/nsh
run() { n=$1; shift; if "$@" > "$LOGS/$n.log" 2>&1; then echo "ok $n $(date +%H:%M)"; else echo "FAIL $n"; tail -5 "$LOGS/$n.log"; return 1; fi; }
apps=${*:-flutter dartnative reactnative loom nitroui one nsh nshrust whisker rune lynx}
for a in $apps; do case $a in
  flutter) (cd $B/apps/flutter && run flutter flutter build apk --release --target-platform android-arm64 && cp build/app/outputs/flutter-apk/app-release.apk $O/flutter.apk) ;;
  dartnative) (cd $B/apps/dartnative && run dartnative $HOME/zero/bin/dn build apk --release --target-platform android-arm64 && cp build/app/outputs/dn-apk/app-release.apk $O/dartnative.apk) ;;
  # Loom builds React Native's Android code from source; Android lint (a release-build check that changes nothing in
  # the APK) crashes on Loom's BatchedAnimatedPropsMountItem.kt (a lint bug, since 0d81600, 26 Dec), so Loom skips lint vital.
  reactnative|loom) (cd $B/apps/$a && run $a-install bun install --frozen-lockfile && cd android && run $a ./gradlew --no-daemon -PreactNativeArchitectures=arm64-v8a assembleRelease \
      $([ $a = loom ] && echo -x lintVitalRelease -x lintVitalAnalyzeRelease -x lintVitalReportRelease) && cp app/build/outputs/apk/release/app-release.apk $O/$a.apk) ;;
  nitroui) (cd $B/apps/nitroui && run nitroui-install bun install --frozen-lockfile && run nitroui bun run android --build-only --release && cp android/app/build/outputs/apk/release/app-release.apk $O/nitroui.apk) ;;
  one) (cd $B/apps/one && run one $T/one/bin/one build --target android && cp .one/native/android/app.apk $O/one.apk) ;;
  nsh) (cd $B/apps/nsh && run nsh $NSH package . --target android --abi arm64-v8a && cp ".nsh/out/Saldoa NSH.apk" $O/nsh.apk) ;;
  nshrust) (cd $B/apps/nsh-rust && run nshrust $NSH package . --target android --abi arm64-v8a && cp ".nsh/out/Saldoa NSH Rust.apk" $O/nshrust.apk) ;;
  whisker) (cd $B/apps/whisker && PATH=$HOME/.whisker-0.19.7/bin:$PATH WHISKER_CLI=$HOME/.whisker-0.19.7/bin/whisker run whisker ./build.sh android && cp gen/android/app/build/outputs/apk/release/app-release.apk $O/whisker.apk) ;;
  rune) (cd $B/apps/rune && export ANDROID_NDK_HOME=$ANDROID_HOME/ndk/29.0.14206865 KOTLIN_HOME=$T/kotlinc-2.5.0 PATH=$T/kotlinc-2.5.0/bin:$PATH && run rune $T/rune/bin/rune android build --release --abi arm64-v8a && cp target/android/saldoa-rune/saldoa-rune-arm64-v8a.apk $O/rune.apk) ;;
  lynx) run lynx $B/apps/lynx/build.sh ;;
esac; done
