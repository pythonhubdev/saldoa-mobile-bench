#!/usr/bin/env python3
"""Overall v2 Android score from a report2 summary (results/android2/*.json): rank2.py results/android2/mi11xpro-run1.json

Score = geometric mean of (value / best value) over five equal parts; 1.00 would be best at everything.
  launch       Welcome cold launch (median)
  screens      geometric mean of Log in to Home and Tab to Activity (medians)
  taps         geometric mean of eye tap P95 (Home) and filter chip tap P95 (Activity), input to frame shown
  smoothness   geometric mean of (1 + % frames missed) for flings and drags on Activity
  memory       PSS after scrolling Activity
"""
import json, math, sys
gm = lambda xs: math.exp(sum(map(math.log, xs)) / len(xs))
d = {}
for p in sys.argv[1:]: d |= json.load(open(p))
v = {a: {"launch": s["launch_p50"], "screens": gm([s["login_p50"], s["tab_p50"]]), "taps": gm([s["eye_p95"], s["chip_p95"]]),
         "smoothness": gm([1 + s["fling_missed_pct"], 1 + s["drag_missed_pct"]]), "memory": s["pss_scrolled"]} for a, s in d.items()}
best = {k: min(x[k] for x in v.values()) for k in next(iter(v.values()))}
score = {a: gm([x[k] / best[k] for k in x]) for a, x in v.items()}
for a in sorted(score, key=score.get):
    print(f"{a:12} {score[a]:.2f}  " + "  ".join(f"{k} {v[a][k] / best[k]:.2f}" for k in best))
