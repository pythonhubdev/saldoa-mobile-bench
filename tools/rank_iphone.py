#!/usr/bin/env python3
"""Rank frameworks on iPhone raw data: rank_iphone.py results/iphone/raw/*.jsonl

Score = geometric mean of (value / best value) over launch, CPU per tap, CPU per fling and memory after scrolling.
A run whose tests did not all pass is left out. Each value is the median over rounds of that round's median.
"""
import json, math, random, statistics as st, sys
from collections import Counter, defaultdict
WANT = {("testLaunch", "AppLaunch.duration"): "launch_ms", ("testTaps", ".time"): "tap_cpu_ms", ("testScroll", ".time"): "fling_cpu_ms",
        ("testScroll", "physical_absolute"): "memory_mb", ("testScroll", "time.ratio"): "hitch_ms_per_s", ("testScroll", ".number"): "hitches"}
SCALE = {"launch_ms": 1000, "tap_cpu_ms": 1000 / 8, "fling_cpu_ms": 1000 / 4, "memory_mb": 1 / 1024, "hitch_ms_per_s": 1, "hitches": 1}
R = defaultdict(lambda: defaultdict(list))
for path in sys.argv[1:]:
    for line in open(path):
        d = json.loads(line)
        if d["exit"]: print("left out:", d["app"], d["round"]); continue
        for m in d["metrics"]:
            for (test, end), name in WANT.items():
                if m["test"] == test and m["id"].endswith(end) and m["values"]:
                    R[d["app"]][name].append(st.median(m["values"]) * SCALE[name])
parts = ["launch_ms", "tap_cpu_ms", "fling_cpu_ms", "memory_mb"]
def score(v):
    best = {p: min(x[p] for x in v.values()) for p in parts}
    return {a: math.exp(st.mean(math.log(x[p] / best[p]) for p in parts)) for a, x in v.items()}
total = score({a: {p: st.median(x[p]) for p in parts} for a, x in R.items()})
random.seed(1); places = defaultdict(Counter); N = 4000
for _ in range(N):
    t = score({a: {p: st.median(random.choice(x[p]) for _ in x[p]) for p in parts} for a, x in R.items()})
    for i, a in enumerate(sorted(t, key=t.get), 1): places[a][i] += 1
print("app          score  n " + " ".join(p.rjust(24) for p in SCALE))
for a in sorted(total, key=total.get):
    x = R[a]
    print(f"{a:12} {total[a]:5.2f} {len(x['launch_ms'])} ", *(f"{st.median(x[p]):.1f} ({min(x[p]):.1f}-{max(x[p]):.1f})".rjust(24) if x[p] else "-" for p in SCALE),
          " ", ", ".join(f"#{k} {v / N:.0%}" for k, v in sorted(places[a].items())))
for drop in parts[:]:
    parts = [p for p in ["launch_ms", "tap_cpu_ms", "fling_cpu_ms", "memory_mb"] if p != drop]
    t = score({a: {p: st.median(x[p]) for p in parts} for a, x in R.items()})
    print("without", drop, " > ".join(sorted(t, key=t.get)))
