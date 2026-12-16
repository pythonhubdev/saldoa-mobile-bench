#!/bin/sh
# Builds tools/gesture/gesture.apk with the SDK's own tools (no Gradle).
set -e
cd "$(dirname "$0")"
SDK=${ANDROID_HOME:-$HOME/Library/Android/sdk}; BT=$SDK/build-tools/36.0.0; JAR=$SDK/platforms/android-36/android.jar
rm -rf out && mkdir -p out/classes out/dex
"$BT/aapt2" compile --dir res -o out/res.zip
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml -o out/base.apk out/res.zip
javac -source 17 -target 17 -nowarn -classpath "$JAR" -d out/classes src/in/saldoa/bench/gesture/GestureService.java
"$BT/d8" --min-api 26 --lib "$JAR" --output out/dex $(find out/classes -name '*.class')
cp out/base.apk out/unsigned.apk && (cd out/dex && zip -q ../unsigned.apk classes.dex)
"$BT/zipalign" -f 4 out/unsigned.apk out/aligned.apk
"$BT/apksigner" sign --ks "$HOME/.android/debug.keystore" --ks-pass pass:android --out gesture.apk out/aligned.apk
echo "built $(pwd)/gesture.apk"
