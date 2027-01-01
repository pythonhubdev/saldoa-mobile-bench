#!/bin/zsh
# Android run 6 (iQOO Z6 Pro; METHODOLOGY-v3, amendment of 31 Dec 2026): run 5's protocol, every framework at its latest version, with a new
# seed (20261231): warm-up + 6 shuffled rounds, then the drag
# block. Start detached:  screen -dmS bench6 zsh tools/v3/run6_android.sh
cd "${0:A:h}/../.."
[ -f local.env ] && . ./local.env   # SERIAL=<adb serial of the phone>
export SERIAL=${SERIAL:?set SERIAL (adb devices), or put it in local.env} INPUT=touch SCREEN_H=2404
OUT=iqooz6pro-v3-run6; SEED=20261231; LOG=results/v3/android/raw/$OUT-console.log
ADB=(~/Library/Android/sdk/platform-tools/adb -s $SERIAL)
# Never add to an existing run.
if [ -e results/v3/android/raw/$OUT-runs.jsonl ]; then echo "$OUT already has data; pick a new name"; exit 1; fi
mkdir -p results/v3/android/raw
if pgrep -f "bench3_android.py" >/dev/null; then echo "another harness is running; not starting" | tee -a $LOG; exit 1; fi
# Watchdog: notes (does not act) when no run has been written for 25 minutes.
( while sleep 300; do f=results/v3/android/raw/$OUT*-runs.jsonl(Nom[1]); [ -n "$f" ] && [ $(( $(date +%s) - $(stat -f %m $f) )) -gt 1500 ] && echo "$(date) WATCHDOG: no run written for 25 min" >> $LOG; pgrep -f run6_android.sh >/dev/null || exit; done ) &
caffeinate -dimsu -w $$ &
echo "$(date) start main" >> $LOG
$ADB shell settings put system pointer_location 0
.toolchains/venv/bin/python -u tools/v3/bench3_android.py --rounds 6 --seed $SEED --out $OUT >> $LOG 2>&1
echo "$(date) start drag" >> $LOG
$ADB shell settings put system pointer_location 1
.toolchains/venv/bin/python -u tools/v3/bench3_android.py --phase drag --rounds 6 --seed $SEED --out $OUT-drag >> $LOG 2>&1
$ADB shell settings put system pointer_location 0
echo "$(date) finished" >> $LOG
