#!/bin/bash
# One timed run of the max builds (default: all in apps.json except NSH) (method: results/web/README.md). Write the amendment first.
#   OUT=mac-run11 SEED=20270104 screen -dmS web harness/run.sh       APPS="nsh-max one-max" runs only those; ROUNDS default 5; PHASES="warm" for one test
# Starts its own servers (cold 41xx, warm 42xx, both with normal caching headers), keeps the Mac awake while it runs, and
# stops the servers at the end.
set -u; cd "$(dirname "$0")"; W=$(cd ../.. && pwd)
: "${OUT:?set OUT to a new run name}" "${SEED:?set SEED}"; ROUNDS=${ROUNDS:-5}; PHASES=${PHASES:-load,warm,first_tap,interact}; APPS=${APPS:-tanstack-max one-max octane-tanstack-max octane-app-max rune-max flutter-max tanstack-solid-max}
[ -e "../results/$OUT.jsonl" ] && { echo "$OUT already has data; pick a new name"; exit 1; }
export PY=$W/.toolchains/venv/bin/python TMPDIR=$W/scratch/web-tmp; L=$W/logs/web-serve; mkdir -p "$TMPDIR" "$L"
rm -f "$L"/*.log; pids=(); stop() { kill "${pids[@]}" 2>/dev/null; }; trap stop EXIT INT TERM
node -e 'const a=require("./apps.json"),w=process.argv[2].split(" "),s=w.map(n=>a.find(x=>x.name===n)??(console.error("unknown app "+n),process.exit(1)));require("fs").writeFileSync(process.argv[1],JSON.stringify(s))' "$TMPDIR/apps.json" "$APPS" || exit 1
for a in $APPS; do
  p=$(node -p 'new URL(require("./apps.json").find(x=>x.name===process.argv[1]).url).port' "$a")
  lsof -nP -iTCP:$p -iTCP:$((p + 100)) -sTCP:LISTEN >/dev/null && { echo "port $p or $((p + 100)) is in use"; exit 1; }
  # Flutter's wasm threads need a cross-origin isolated page; only its content-hashed files may be cached for good.
  E=(CACHE=1); [ "$a" = flutter-max ] && E+=(COI=1 HASHED=1)
  env "${E[@]}" node serve.mjs "../builds/$a" $p > "$L/$a-cold.log" 2>&1 & pids+=($!)
  env "${E[@]}" node serve.mjs "../builds/$a" $((p + 100)) > "$L/$a-warm.log" 2>&1 & pids+=($!)
done
# Compressing Flutter's engine takes a few minutes; nothing is measured until every server is up.
for a in $APPS; do for k in cold warm; do f=$L/$a-$k.log; n=0; until grep -qs serving "$f"; do sleep 0.5; n=$((n + 1)); [ $n -gt 800 ] && { echo "server not ready: $a $k"; exit 1; }; done; done; done
echo "$(date '+%F %T') start $OUT, seed $SEED, $ROUNDS rounds, $PHASES: $APPS" | tee -a "../results/$OUT.log"
caffeinate -ims node bench.cjs --apps "$TMPDIR/apps.json" --channel chrome --rounds $ROUNDS --cpu 4 --seed $SEED --blank 1 --phases "$PHASES" --out "../results/$OUT.jsonl" >> "../results/$OUT.log" 2>&1; rc=$?
echo "$(date '+%F %T') end, exit $rc" | tee -a "../results/$OUT.log"
