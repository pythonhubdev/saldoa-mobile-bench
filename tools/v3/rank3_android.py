"""Post-hoc ranking (NOT pre-registered; METHODOLOGY-v3.md declares no composite score).
Per test: each app's tie-group place from the report (1 + apps in strictly better groups); tests with several tables
are averaged first; then the 8 tests are averaged with equal weight. Sensitivity: drop each test in turn; apps whose
place ranges overlap form one group.
Usage: rank3_android.py results/v3/android/mi11xpro-v3-report.md [table titles to exclude...]"""
import re, sys, statistics as st
md = open(sys.argv[1]).read().split("\n"); excl = set(sys.argv[2:])
metric = table = None; data = {}
for line in md:
    m = re.match(r"## (\d)\. (.*)", line)
    if m: metric = f"{m[1]}. {m[2]}"; continue
    if line.startswith("## "): metric = None; continue
    m = re.match(r"### (.*)", line)
    if m and metric and "as pre-registered" not in m[1]: table = m[1]; data.setdefault(metric, {})[table] = {}; continue
    m = re.match(r"\| ([A-Z]) \| ([^|]+) \| \*\*(-?[\d,.]+)\*\*", line)
    if line.startswith("### "): table = None
    if m and metric and table: data[metric][table][m[2].strip()] = m[1]
ranks = lambda g: {a: 1 + sum(1 for h in g.values() if h < x) for a, x in g.items()}
apps = sorted({a for m in data.values() for t in m.values() for a in t})
pm = {m: {a: st.mean(r[a] for r in [ranks(g) for t, g in ts.items() if g and t not in excl]) for a in apps} for m, ts in data.items()}
ov = {a: st.mean(pm[m][a] for m in pm) for a in apps}
pos = {a: [] for a in apps}
for drop in pm:
    keep = [m for m in pm if m != drop]
    o = sorted(apps, key=lambda a: st.mean(pm[m][a] for m in keep))
    for i, a in enumerate(o): pos[a].append(i + 1)
print("| App | Average place | Place range (drop one test) | " + " | ".join(m.split(".")[0] for m in pm) + " |")
print("| --- | --- | --- | " + " | ".join("---" for _ in pm) + " |")
for a in sorted(apps, key=ov.get):
    print(f"| {a} | {ov[a]:.2f} | {min(pos[a])}–{max(pos[a])} | " + " | ".join(f"{pm[m][a]:.1f}" for m in pm) + " |")
