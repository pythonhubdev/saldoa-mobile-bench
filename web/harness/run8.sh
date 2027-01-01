#!/bin/bash
# Web run 8 (round 3; results/web/README.md, amendment of 31 December 2026): run 7's method, new versions, new seed.
# Start detached:  screen -dmS web8 harness/run8.sh      Trial: ROUNDS=1 OUT=trial-web8 harness/run8.sh
# Starts its own servers (cold 41xx, warm 42xx), keeps the Mac awake while it runs, and stops the servers at the end.
set -u; cd "$(dirname "$0")"; W=$(cd ../.. && pwd)
OUT=${OUT:-mac-run8}; ROUNDS=${ROUNDS:-5}; SEED=20261231
[ -e ../results/$OUT.jsonl ] && { echo "$OUT already has data; pick a new name"; exit 1; }
export PY=$W/mobile/.toolchains/venv/bin/python TMPDIR=$W/scratch/web-tmp; mkdir -p "$TMPDIR" "$W/logs/web-serve"
rm -f "$W"/logs/web-serve/*.log; pids=(); stop() { kill "${pids[@]}" 2>/dev/null; }; trap stop EXIT INT TERM
for s in tanstack:4101 nsh:4102 octane-tsrx:4104 one:4107 tanstack-max:4112 octane-tsrx-max:4113 one-max:4114; do
  a=${s%:*}; p=${s#*:}
  lsof -nP -iTCP:$p -iTCP:$((p + 100)) -sTCP:LISTEN >/dev/null && { echo "port $p or $((p + 100)) is in use"; exit 1; }
  node serve.mjs ../builds/$a $p > "$W/logs/web-serve/$a-cold.log" 2>&1 & pids+=($!)
  CACHE=1 node serve.mjs ../builds/$a $((p + 100)) > "$W/logs/web-serve/$a-warm.log" 2>&1 & pids+=($!)
done
for f in "$W"/logs/web-serve/*.log; do n=0; until grep -q serving "$f"; do sleep 0.5; n=$((n + 1)); [ $n -gt 120 ] && { echo "server not ready: $f"; exit 1; }; done; done
echo "$(date '+%F %T') start $OUT, seed $SEED, $ROUNDS rounds" | tee -a ../results/$OUT.log
caffeinate -ims node bench.cjs --apps apps-run5.json --channel chrome --rounds $ROUNDS --cpu 4 --seed $SEED --blank 1 --out ../results/$OUT.jsonl >> ../results/$OUT.log 2>&1; rc=$?
echo "$(date '+%F %T') end, exit $rc" | tee -a ../results/$OUT.log
