#!/bin/bash
# Web run 10 (results/web/README.md, amendment for run 10): run 9's method, the two new builds only (NSH max, Octane on its
# own app layer), normal caching headers on the cold servers too, new seed.
# Start detached:  screen -dmS web10 harness/run10.sh      Trial: ROUNDS=1 OUT=trial-web10 harness/run10.sh
# Starts its own servers (cold 41xx, warm 42xx), keeps the Mac awake while it runs, and stops the servers at the end.
set -u; cd "$(dirname "$0")"; W=$(cd ../.. && pwd)
OUT=${OUT:-mac-run10}; ROUNDS=${ROUNDS:-5}; SEED=20270103
[ -e ../results/$OUT.jsonl ] && { echo "$OUT already has data; pick a new name"; exit 1; }
export PY=$W/.toolchains/venv/bin/python TMPDIR=$W/scratch/web-tmp; mkdir -p "$TMPDIR" "$W/logs/web-serve"
rm -f "$W"/logs/web-serve/*.log; pids=(); stop() { kill "${pids[@]}" 2>/dev/null; }; trap stop EXIT INT TERM
for s in nsh-max:4115 octane-app-max:4116; do
  a=${s%:*}; p=${s#*:}
  lsof -nP -iTCP:$p -iTCP:$((p + 100)) -sTCP:LISTEN >/dev/null && { echo "port $p or $((p + 100)) is in use"; exit 1; }
  CACHE=1 node serve.mjs ../builds/$a $p > "$W/logs/web-serve/$a-cold.log" 2>&1 & pids+=($!)
  CACHE=1 node serve.mjs ../builds/$a $((p + 100)) > "$W/logs/web-serve/$a-warm.log" 2>&1 & pids+=($!)
done
for f in "$W"/logs/web-serve/*.log; do n=0; until grep -q serving "$f"; do sleep 0.5; n=$((n + 1)); [ $n -gt 120 ] && { echo "server not ready: $f"; exit 1; }; done; done
echo "$(date '+%F %T') start $OUT, seed $SEED, $ROUNDS rounds" | tee -a ../results/$OUT.log
caffeinate -ims node bench.cjs --apps apps-run10.json --channel chrome --rounds $ROUNDS --cpu 4 --seed $SEED --blank 1 --out ../results/$OUT.jsonl >> ../results/$OUT.log 2>&1; rc=$?
echo "$(date '+%F %T') end, exit $rc" | tee -a ../results/$OUT.log
