#!/usr/bin/env python3
"""Overall v2 iPhone score from a report2_iphone summary: rank2_iphone.py results/ios2/iphone-run1.json

Score = geometric mean of (value / best value) over five equal parts; 1.00 would be best at everything.
  launch       Welcome cold launch (XCTest, median)
  taps         geometric mean of app CPU per eye tap (Home) and per filter chip tap (Activity)
  scrolling    app CPU per fling (Activity)
  smoothness   geometric mean of (1 + % of time hitching, i.e. hitch ms per s / 10) for chip taps and flings on Activity (Instruments)
  memory       physical footprint on Activity after the flings
CPU stands in for tap latency here: XCTest gives no input-to-frame time on a phone.
"""
import json, math, sys
gm = lambda xs: math.exp(sum(map(math.log, xs)) / len(xs))
d = {}
for p in sys.argv[1:]: d |= json.load(open(p))
v = {a: {"launch": s["launch_ms"], "taps": gm([s["eye_cpu"], s["chip_cpu"]]), "scrolling": s["fling_cpu"],
         "smoothness": gm([1 + s["chip_hitch"] / 10, 1 + s["fling_hitch"] / 10]), "memory": s["activity_mb"]} for a, s in d.items()}
best = {k: min(x[k] for x in v.values()) for k in next(iter(v.values()))}
score = {a: gm([x[k] / best[k] for k in x]) for a, x in v.items()}
for a in sorted(score, key=score.get):
    print(f"{a:12} {score[a]:.3f}  " + "  ".join(f"{k} {v[a][k] / best[k]:.2f}" for k in best))
