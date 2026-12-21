#!/bin/sh
# Shared access to the benchmark phone for build checks (v3). One user at a time (a mkdir lock).
#   tools/v3/dev.sh install APK
#   tools/v3/dev.sh shot PACKAGE OUT_PREFIX     # cold start; screenshots of Welcome, Home, Activity: OUT_PREFIX-{welcome,home,activity}.png
#   tools/v3/dev.sh gesture "tap 850 2268;sleep 600"   # through the gesture helper
#   tools/v3/dev.sh log PACKAGE                 # the last run's SALDOABENCH markers and crash lines
# A caller that already holds the lock (mkdir /tmp/saldoa-devlock) sets DEVLOCK_HELD=1.
# Tap points (phone, 1080x2400, density 352) can be overridden: LOG_IN="x y" TAB_ACTIVITY="x y".
set -e
ADB="$HOME/Library/Android/sdk/platform-tools/adb -s ${SERIAL:-a1a0b6a7}"
LOCK=/tmp/saldoa-devlock
LOG_IN=${LOG_IN:-"850 2268"}; TAB_ACTIVITY=${TAB_ACTIVITY:-"324 2330"}
lock() { [ -n "$DEVLOCK_HELD" ] && return 0; n=0; while ! mkdir $LOCK 2>/dev/null; do sleep 2; n=$((n+1)); [ $n -gt 600 ] && { echo "device lock busy for 20 min" >&2; exit 1; }; done; trap 'rmdir $LOCK 2>/dev/null' EXIT; return 0; }
awake() { $ADB shell am start -n in.saldoa.bench.keepawake/.Main >/dev/null 2>&1; }
gesture() {
  id=$(date +%s%N 2>/dev/null || date +%s); $ADB shell "am broadcast -a in.saldoa.bench.gesture.RUN -p in.saldoa.bench.gesture --es id $id --es script '$1'" >/dev/null
  n=0; until $ADB logcat -d -s SaldoaGesture:I | grep -q "GESTURE_DONE $id"; do sleep 0.3; n=$((n+1)); [ $n -gt 200 ] && { echo "gesture timed out" >&2; return 1; }; done
  return 0
}
case "$1" in
  install) lock; $ADB install -r "$2"; awake ;;
  gesture) lock; gesture "$2" ;;
  shot)
    lock; P=$2; O=$3
    $ADB shell am force-stop $P; $ADB logcat -c
    $ADB shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep 4
    $ADB exec-out screencap -p > "$O-welcome.png"
    gesture "tap $LOG_IN"; sleep 3; $ADB exec-out screencap -p > "$O-home.png"
    gesture "tap $TAB_ACTIVITY"; sleep 3; $ADB exec-out screencap -p > "$O-activity.png"
    $ADB logcat -d | grep -E "SALDOABENCH|FATAL|AndroidRuntime" | tail -20
    $ADB shell am force-stop $P; awake ;;
  log) $ADB logcat -d | grep -E "SALDOABENCH|FATAL|AndroidRuntime|$2" | tail -60 ;;
  *) echo "usage: see the header" >&2; exit 2 ;;
esac
