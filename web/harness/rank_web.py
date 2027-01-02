"""Average-place ranking for the web benchmark, the same method as saldoa-mobile-bench tools/v3/rank3_android.py.
Per table: apps sorted by median; neighbours tie when the median gap is under one refresh at 60 Hz (16.7 ms, time
metrics) or their per-round IQRs overlap; ties chain into groups; place = 1 + apps in strictly better groups.
Tests with several tables are averaged first, then the 8 tests with equal weight. Sensitivity: drop each test in turn.
Usage: rank_web.py results/a.jsonl [more.jsonl] [--apps a,b,c] [--method=2]
--method=2 (web round 2, 27 December 2026): test 5 averages first frame and settled for each tap (as on mobile);
test 6 is blank rows by the magenta sentinel (interact.blank, from bench.cjs --blank 1) in place of Chrome's
missing-content flag."""
import json, sys, statistics as st
args = [a for a in sys.argv[1:] if not a.startswith('--')]
M2 = '--method=2' in sys.argv
warm = next((a.split('=',1)[1] for a in sys.argv[1:] if a.startswith('--warm=')), None)
only = next((a.split('=',1)[1].split(',') for a in sys.argv[1:] if a.startswith('--apps=')), None)
rows = [json.loads(l) for f in args for l in open(f)]
if warm:  # take test 2 from a separate warm-load run (same apps, same number of rounds)
    W = {(r['app'], r['round']): r['warm'] for r in map(json.loads, open(warm))}
    for r in rows: r['warm'] = W[(r['app'], r['round'])]
if only: rows = [r for r in rows if r['app'] in only]
def g(r, p):
    for k in p.split('.'): r = r.get(k) if isinstance(r, dict) else None
    return r
TESTS = {  # test: [(table, path, is_time)]
  '1 Cold load': [('welcome', 'load.welcome_ready_ms', True)],
  '2 Warm load': [('welcome', 'warm.welcome_ready_ms', True)],
  '3 First working tap': [('tap', 'first_tap.first_working_tap_ms', True)],
  '4 Screen change': [('home', 'interact.log_in_to_home_ms', True), ('activity', 'interact.tab_to_activity_ms', True)],
  '5 Tap to settled': [('eye', 'interact.eye_settle_p50', True), ('chip', 'interact.chip_settle_p50', True)],
  '6 Missing rows': [('fling', 'interact.fling.missing_frames', False), ('drag', 'interact.drag.missing_frames', False)],
  '7 Dropped frames': [('fling', 'interact.fling.dropped_pct', False), ('drag', 'interact.drag.dropped_pct', False)],
  '8 Memory': [('renderer', 'interact.renderer_rss_mb', False)],
}
if M2:
    TESTS['5 Tap response'] = [('eye first', 'interact.eye_first_p50', True), ('eye settled', 'interact.eye_settle_p50', True),
                               ('chip first', 'interact.chip_first_p50', True), ('chip settled', 'interact.chip_settle_p50', True)]
    TESTS['6 Blank rows'] = [('fling', 'interact.blank.fling.blank_frames', False), ('drag', 'interact.blank.drag.blank_frames', False)]
    TESTS = {k: TESTS[k] for k in sorted(TESTS)}
    del TESTS['6 Missing rows'], TESTS['5 Tap to settled']
apps = sorted({r['app'] for r in rows})
def stats(v):
    q = st.quantiles(v, n=4, method='inclusive') if len(v) > 1 else [v[0]] * 3
    return st.median(v), q[0], q[2]
def places(path, is_time):
    s = {a: stats([g(r, path) for r in rows if r['app'] == a]) for a in apps}
    order = sorted(apps, key=lambda a: s[a][0]); groups = [[order[0]]]
    for a in order[1:]:
        b = groups[-1][-1]; (ma, la, ha), (mb, lb, hb) = s[a], s[b]
        tie = (is_time and abs(ma - mb) < 16.7) or (la <= hb and lb <= ha)
        if tie: groups[-1].append(a)
        else: groups.append([a])
    out = {}; better = 0
    for grp in groups:
        for a in grp: out[a] = 1 + better
        better += len(grp)
    return out, s
pm, detail = {}, {}
for t, tables in TESTS.items():
    ps = [places(p, it) for _, p, it in tables]
    pm[t] = {a: st.mean(p[0][a] for p in ps) for a in apps}
    detail[t] = ps
ov = {a: st.mean(pm[t][a] for t in pm) for a in apps}
pos = {a: [] for a in apps}
for drop in pm:
    keep = [t for t in pm if t != drop]
    o = sorted(apps, key=lambda a: st.mean(pm[t][a] for t in keep))
    for i, a in enumerate(o): pos[a].append(i + 1)
print('| App | Average place | Place range (drop one test) | ' + ' | '.join(t.split()[0] for t in pm) + ' |')
print('| --- | --- | --- | ' + ' | '.join('---' for _ in pm) + ' |')
for a in sorted(apps, key=ov.get):
    print(f'| {a} | {ov[a]:.2f} | {min(pos[a])}–{max(pos[a])} | ' + ' | '.join(f'{pm[t][a]:.1f}' for t in pm) + ' |')
print()
for t, ps in detail.items():
    for (name, path, _), (pl, s) in zip(TESTS[t], ps):
        print(t, name, ' '.join(f"{a}={s[a][0]:.1f}[{s[a][1]:.1f}-{s[a][2]:.1f}]#{pl[a]}" for a in sorted(apps, key=lambda a: s[a][0])))
