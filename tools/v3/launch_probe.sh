#!/bin/zsh
# Launch-metric probe: N runs of testLaunch (1 measured launch) per app; for each run the metric value (or EMPTY)
# and XCTest's own launch-to-idle time of the measured launch.
cd /Users/vetrichelvan/Documents/Projects/Startups/Saldoa/saldoa-mobile-bench
D=00008130-000C18D63EA0001C; S=/private/tmp/claude-501/s/559225836981/scratchpad/lprobe; mkdir -p $S
X=$(ls tools/ios-runner/build/dev/Build/Products/*.xctestrun)
for app in ${=APPS}; do
  .toolchains/venv/bin/python -c "
import sys;sys.argv=['x'];sys.path.insert(0,'tools/v3');sys.path.insert(0,'tools')
import bench3_iphone as b; b.clear_bench_apps('$D')"
  B=$(plutil -extract CFBundleIdentifier raw results/builds/v3/ios-signed/$app.app/Info.plist)
  xcrun devicectl device install app --device $D results/builds/v3/ios-signed/$app.app >/dev/null 2>&1; sleep 10
  for i in $(seq 1 ${N:-10}); do
    rm -rf $S/r.xcresult
    TEST_RUNNER_BUNDLE_ID=$B TEST_RUNNER_ITERATIONS=1 xcodebuild test-without-building -xctestrun $X -destination id=$D -resultBundlePath $S/r.xcresult -only-testing:SaldoaBenchUITests/Device2Tests/testLaunch > $S/$app-$i.log 2>&1
    v=$(xcrun xcresulttool get test-results metrics --path $S/r.xcresult | python3 -c 'import json,sys; d=json.load(sys.stdin); v=[m["measurements"] for t in d for r in t["testRuns"] for m in r["metrics"]]; print(v[0][0] if v else "EMPTY")')
    idle=$(python3 - $S/$app-$i.log <<'PY'
import re,sys
t=[float(m.group(1)) for m in re.finditer(r"t =\s+([\d.]+)s\s+Wait for .* to idle", open(sys.argv[1]).read())]
L=[float(m.group(1)) for m in re.finditer(r"t =\s+([\d.]+)s\s+(?:Open|Terminate) ", open(sys.argv[1]).read())]
print(" ".join(f"{x:.2f}" for x in L))
PY
)
    echo "$app $i $v | $idle"
  done
done
