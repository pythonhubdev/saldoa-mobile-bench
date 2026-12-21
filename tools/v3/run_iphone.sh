#!/bin/bash
# Detached v3 iPhone run: waits until the phone lets the test runner open (developer trusted, unlocked), then runs
# tools/v3/bench3_iphone.py over every signed app in results/builds/v3/ios-signed. Keeps the Mac awake while it runs.
#   screen -dmS saldoa-ios tools/v3/run_iphone.sh
B=$(cd "$(dirname "$0")/../.." && pwd); cd "$B"; caffeinate -dimsu -w $$ &
D=${DEVICE:-00008130-000C18D63EA0001C}; LOG=results/v3/ios/data/run.log; mkdir -p results/v3/ios/data
ORDER="nshrust flutter loom reactnative nsh nitroui one whisker dartnative lynx rune"
until xcrun devicectl device process launch --terminate-existing --device $D in.saldoa.bench.runner.SaldoaBenchUITests.xctrunner >/dev/null 2>&1; do
  echo "$(date +%H:%M) waiting: the runner cannot open yet (developer not trusted, or phone locked)" >> $LOG; sleep 120; done
apps=$(for a in $ORDER; do [ -d results/builds/v3/ios-signed/$a.app ] && echo -n "$a,"; done); apps=${apps%,}
echo "$(date +%H:%M) start: $apps" >> $LOG
.toolchains/venv/bin/python tools/v3/bench3_iphone.py --device $D --apps-dir results/builds/v3/ios-signed --apps "$apps" \
  --rounds ${ROUNDS:-6} --first-round ${FIRST:-0} --shots --out iphone-v3 >> $LOG 2>&1
echo "$(date +%H:%M) done" >> $LOG
