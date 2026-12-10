#!/usr/bin/env python3
"""Median and IQR per app from raw JSONL: summarize.py results/android/raw/main1.jsonl [...]"""
import json, statistics as st, sys
from collections import defaultdict
d = defaultdict(lambda: defaultdict(list)); errors = []
for path in sys.argv[1:]:
    for line in open(path):
        r = json.loads(line)
        if r["kind"] == "error": errors.append(r); continue
        for k, v in r.items():
            if isinstance(v, (int, float)) and not isinstance(v, bool) and k not in ("round", "n"): d[r["app"]][k].append(v)
        if r.get("alive") is False: errors.append(r)
keys = list(dict.fromkeys(k for a in d.values() for k in a))
out = {a: {k: {"n": len(v), "median": round(st.median(v), 2),
               "q1": round(st.quantiles(v, n=4)[0], 2) if len(v) > 1 else v[0],
               "q3": round(st.quantiles(v, n=4)[2], 2) if len(v) > 1 else v[0]} for k, v in m.items()} for a, m in d.items()}
if __name__ == "__main__":
    print("metric".ljust(26) + "".join(a[:11].rjust(18) for a in out))
    for k in keys:
        print(k.ljust(26) + "".join((f"{m[k]['median']:g} ({m[k]['q1']:.4g}-{m[k]['q3']:.4g})" if k in m else "-").rjust(18) for m in out.values()))
    print("errors:", errors)
    json.dump(out, open("/tmp/summary.json", "w")) if False else None
