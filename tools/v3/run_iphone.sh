#!/bin/bash
# Detached v3 iPhone run: waits until the phone lets the test runner open (developer trusted, unlocked), then runs
# tools/v3/bench3_iphone.py over every signed app in results/builds/v3/ios-signed. Keeps the Mac awake while it runs.
#   OUT=<new run name> SEED=<number> screen -dmS saldoa-ios tools/v3/run_iphone.sh
# Watchdog: if the run stops before "FINISHED", or its log is silent for 40 minutes (a hung step), it is stopped and
# restarted with --resume, which keeps every valid pass already measured. Nothing is ever put on the phone's screen
# except the apps and the test runner.
B=$(cd "$(dirname "$0")/../.." && pwd); cd "$B"
# OUT names the run (results/v3/ios/raw/$OUT-*.jsonl). No default: with --resume, the old default (iphone-v3) would
# have added new passes to the 22-23 December run.
: "${OUT:?set OUT to a new run name, e.g. OUT=iphone-v3-run2}"
: "${SEED:?set SEED (recorded in every row; the app order of each round is shuffled from it)}"
# One run at a time: a second copy would drive the phone at the same moment and spoil both runs' numbers.
LOCK=results/v3/ios/data/run.pid
mkdir -p results/v3/ios/data
if [ -f $LOCK ] && kill -0 "$(cat $LOCK)" 2>/dev/null; then echo "another run is active (pid $(cat $LOCK))"; exit 1; fi
if pgrep -f "Python -u tools/v3/bench3_iphone[.]py" >/dev/null; then echo "a bench3_iphone.py process is already running"; exit 1; fi
echo $$ > $LOCK; trap 'rm -f $LOCK; pkill -P $$' EXIT
caffeinate -dimsu -w $$ &
[ -f local.env ] && . ./local.env   # DEVICE=<the iPhone's identifier>
D=${DEVICE:?set DEVICE (xcrun devicectl list devices), or put it in local.env}; LOG=results/v3/ios/data/$OUT.log; mkdir -p results/v3/ios/data
ORDER=${ORDER:-"nshrust flutter loom reactnative nsh nitroui one whisker dartnative lynx rune"}
until xcrun devicectl device process launch --terminate-existing --device $D in.saldoa.bench.runner.SaldoaBenchUITests.xctrunner >/dev/null 2>&1; do
  echo "$(date +%H:%M) waiting: the runner cannot open yet (developer not trusted, or phone locked)" >> $LOG; sleep 120; done
apps=$(for a in $ORDER; do [ -d results/builds/v3/ios-signed/$a.app ] && echo -n "$a,"; done); apps=${apps%,}
echo "$(date +%H:%M) start: $apps (seed $SEED)" >> $LOG
for try in 1 2 3 4 5 6; do
  pgrep -f "Python -u tools/v3/bench3_iphone[.]py" >/dev/null && { echo "$(date +%H:%M) another bench3_iphone.py is running; stopping" >> $LOG; exit 1; }
  .toolchains/venv/bin/python -u tools/v3/bench3_iphone.py --device $D --apps-dir results/builds/v3/ios-signed --apps "$apps" \
    --rounds ${ROUNDS:-6} --first-round ${FIRST:-0} --out "$OUT" --seed $SEED --resume >> $LOG 2>&1 &
  P=$!
  while kill -0 $P 2>/dev/null; do
    sleep 60
    if [ $(( $(date +%s) - $(stat -f %m $LOG) )) -gt 2400 ]; then
      echo "$(date +%H:%M) watchdog: log silent for 40 min, restarting" >> $LOG
      pkill -P $P; kill $P; pkill -f "xctrace record --device $D"; sleep 5
    fi
  done
  tail -1 $LOG | grep -q FINISHED && break
  echo "$(date +%H:%M) watchdog: run stopped early (try $try), resuming" >> $LOG; sleep 30
done
echo "$(date +%H:%M) done" >> $LOG
