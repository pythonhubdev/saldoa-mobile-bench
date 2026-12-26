# touchplay

Scripted touches for the Android benchmark from run 4 (iQOO Z6 Pro) on, replacing the gesture helper app.
A virtual touchscreen made with Linux uinput (`/dev/uinput` is open to adb shell through its `uhid` group); Android
reads it like any touchscreen. Taps are held 40 ms; swipes are straight lines at constant speed with a position every
4 ms. The timing runs on the phone, and one process serves a whole session (`bench3_android.py`, `INPUT=touch`).

Build and install (NDK 29):

    $ANDROID_HOME/ndk/29.0.14206865/toolchains/llvm/prebuilt/darwin-x86_64/bin/aarch64-linux-android34-clang -O2 -Wall -o touchplay touchplay.c
    adb push touchplay /data/local/tmp/touchplay
