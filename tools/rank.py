#!/usr/bin/env python3
"""Rank frameworks on the Android raw data: rank.py results/android/raw/main2.jsonl

Score = geometric mean of (value / best value) over four equal parts; 1.00 would be best at everything.
  launch   ready_ms (cold start to the first full Overview)
  taps     geometric mean of CPU per range tap, CPU to open Activity, CPU per filter tap
  scroll   app CPU while flinging the list
  memory   PSS after scrolling
Frame rate is reported, not scored: an emulator at 60 Hz ties almost everyone. App size is reported, not scored.
Each value is a median. The bootstrap resamples whole rounds, so it shows whether a place in the ranking is real.
"""
import json, math, random, statistics as st, sys
from collections import Counter, defaultdict
L, S = defaultdict(lambda: defaultdict(list)), defaultdict(dict)
for path in sys.argv[1:]:
    for line in open(path):
        r = json.loads(line)
        if r["kind"] == "launch": L[r["app"]][r["round"]].append(r["ready_ms"])
        if r["kind"] == "session": S[r["app"]][r["round"]] = r
gm = lambda xs: math.exp(st.mean(map(math.log, xs)))
def values(app, rounds):
    m = lambda k: st.median(S[app][x][k] for x in rounds)
    return {"launch": [st.median(v for x in rounds for v in L[app][x])],
            "taps": [m("range_cpu_ms_per_tap"), m("open_activity_cpu_ms"), m("filter_cpu_ms_per_tap")],
            "scroll": [m("scroll_cpu_pct")], "memory": [m("scrolled_pss_mb")]}
def scores(rounds_of, parts=("launch", "taps", "scroll", "memory")):
    v = {a: values(a, rounds_of[a]) for a in S}
    best = {p: [min(v[a][p][i] for a in v) for i in range(len(next(iter(v.values()))[p]))] for p in parts}
    part = {a: {p: gm([x / b for x, b in zip(v[a][p], best[p])]) for p in parts} for a in v}
    return {a: gm(part[a].values()) for a in v}, part
full = {a: sorted(S[a]) for a in S}
total, part = scores(full)
order = sorted(total, key=total.get)
random.seed(1); places = defaultdict(Counter); N = 4000
for _ in range(N):
    t, _p = scores({a: [random.choice(full[a]) for _ in full[a]] for a in S})
    for i, a in enumerate(sorted(t, key=t.get), 1): places[a][i] += 1
print("app          score   launch  taps  scroll  memory   bootstrap places")
for a in order:
    print(f"{a:12} {total[a]:5.2f}  " + "  ".join(f"{part[a][p]:5.2f}" for p in part[a]) + "   " + ", ".join(f"#{k} {v/N:.0%}" for k, v in sorted(places[a].items())))
print("\nleave one part out:")
for drop in ("launch", "taps", "scroll", "memory"):
    t, _p = scores(full, [p for p in ("launch", "taps", "scroll", "memory") if p != drop])
    print(f"  without {drop:7}", " > ".join(sorted(t, key=t.get)))
