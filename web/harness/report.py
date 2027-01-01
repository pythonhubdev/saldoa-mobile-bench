#!/usr/bin/env python3
"""Web benchmark tables from a bench.cjs results file: per app, the median over rounds and the per-round IQR.

    python3 harness/report.py results/mac-run3.jsonl > results/web/tables.md

Lower is better everywhere except where a table says otherwise. Rows with an "error" in a phase are left out of that
phase's numbers and counted in the n column.
"""
import json, statistics, sys
from collections import defaultdict

NAMES = {
    "tanstack": "TanStack Start (React)", "octane-tsrx": "TanStack Start on Octane (.tsrx)",
    "octane": "TanStack Start on Octane (.tsx)", "nsh": "NSH (TS)", "nshrust": "NSH (Rust)", "one": "One",
    "rune": "Rune (provided build)", "rune-llvm": "Rune, LLVM --size", "rune-llvm-opt": "Rune, LLVM --size + wasm-opt",
    "rune-forge": "Rune, Forge --size", "rune-forge-opt": "Rune, Forge --size + wasm-opt",
}


def get(row, path):
    v = row
    for k in path.split("."):
        if not isinstance(v, dict) or k not in v: return None
        v = v[k]
    return v


def stat(xs):
    xs = [x for x in xs if isinstance(x, (int, float))]
    if not xs: return None
    xs.sort()
    q = statistics.quantiles(xs, n=4, method="inclusive") if len(xs) > 1 else [xs[0], xs[0], xs[0]]
    return statistics.median(xs), q[0], q[2], len(xs)


def fmt(v, d=0):
    return "–" if v is None else f"{v:,.{d}f}"


def table(rows_by_app, title, cols, sort_key, note=""):
    """cols: [(header, path, decimals, scale)]; sorted by the median of sort_key."""
    out = [f"### {title}", "", note, ""] if note else [f"### {title}", ""]
    out.append("| App | " + " | ".join(h for h, *_ in cols) + " | n |")
    out.append("| --- | " + " | ".join("---" for _ in cols) + " | --- |")
    def key(app):
        s = stat([get(r, sort_key) for r in rows_by_app[app]])
        return (s is None, s[0] if s else 0)
    for app in sorted(rows_by_app, key=key):
        rs = rows_by_app[app]
        cells, n = [], 0
        for h, path, d, scale in cols:
            s = stat([get(r, path) * scale if isinstance(get(r, path), (int, float)) else None for r in rs])
            if s is None: cells.append("–"); continue
            n = max(n, s[3])
            cells.append(f"**{fmt(s[0], d)}** ({fmt(s[1], d)}–{fmt(s[2], d)})" if s[3] > 1 else f"**{fmt(s[0], d)}**")
        out.append(f"| {NAMES.get(app, app)} | " + " | ".join(cells) + f" | {n} |")
    return "\n".join(out) + "\n"


def main(path):
    rows = [json.loads(l) for l in open(path) if l.strip()]
    by = defaultdict(list)
    for r in rows: by[r["app"]].append(r)
    errors = [(r["app"], r["round"], k, r[k]["error"]) for r in rows for k in ("load", "warm", "first_tap", "interact")
              if isinstance(r.get(k), dict) and "error" in r[k]]
    head = rows[0]
    print(f"Source: `{path}` · {len(rows)} rows · {len(by)} apps · rounds {min(r['round'] for r in rows)}–{max(r['round'] for r in rows)} · "
          f"browser {head.get('browser_version', head.get('chromium'))} · CPU ×{head['cpu_throttle']} · seed {head['seed']}\n")
    print("Cells: **median** (IQR of the per-round values).\n")
    print(table(by, "Cold load (first visit, nothing cached)", [
        ("welcome_ready ms", "load.welcome_ready_ms", 0, 1), ("FCP ms", "load.fcp_ms", 0, 1), ("LCP ms", "load.lcp_ms", 0, 1),
        ("KB on the wire", "load.bytes", 0, 1 / 1024), ("requests", "load.requests", 0, 1)], "load.welcome_ready_ms",
        "Lighthouse mobile network (150 ms RTT, 1.6 Mbit/s down, 750 kbit/s up), CPU ×4."))
    print(table(by, "Warm load (repeat visit, HTTP and code caches filled)", [
        ("welcome_ready ms", "warm.welcome_ready_ms", 0, 1), ("FCP ms", "warm.fcp_ms", 0, 1), ("LCP ms", "warm.lcp_ms", 0, 1),
        ("KB on the wire", "warm.bytes", 1, 1 / 1024), ("from cache", "warm.from_cache", 0, 1)], "warm.welcome_ready_ms",
        "Same throttling. One priming visit, 5 s idle, then measured from about:blank."))
    print(table(by, "Becoming usable and navigating (ms)", [
        ("first working tap", "first_tap.first_working_tap_ms", 0, 1), ("Log in → Home", "interact.log_in_to_home_ms", 0, 1),
        ("tab → Activity", "interact.tab_to_activity_ms", 0, 1)], "first_tap.first_working_tap_ms",
        "First working tap: no network throttling, Log in tapped every 50 ms from navigation."))
    print(table(by, "Taps: input to presented frame (ms)", [
        ("Hide amounts, first p50", "interact.eye_first_p50", 1, 1), ("Hide amounts, settle p95", "interact.eye_settle_p95", 1, 1),
        ("filter chip, first p50", "interact.chip_first_p50", 1, 1), ("filter chip, settle p95", "interact.chip_settle_p95", 1, 1)],
        "interact.chip_settle_p95", "20 taps each. First: input to the first presented frame. Settle: to the last frame before 250 ms of stillness."))
    print(table(by, "Scrolling the 10,000-row Activity list", [
        ("fling dropped %", "interact.fling.dropped_pct", 2, 1), ("fling frames missing content", "interact.fling.missing_frames", 0, 1),
        ("drag dropped %", "interact.drag.dropped_pct", 2, 1), ("drag frames missing content", "interact.drag.missing_frames", 0, 1)],
        "interact.fling.missing_frames"))
    print(table(by, "Memory after scrolling (MB)", [
        ("renderer RSS", "interact.renderer_rss_mb", 0, 1), ("GPU process RSS", "interact.gpu_rss_mb", 0, 1),
        ("JS heap", "interact.js_heap_mb", 0, 1)], "interact.renderer_rss_mb"))
    taps = {a: sorted({get(r, 'interact.taps_matched') for r in rs} - {None}) for a, rs in by.items()}
    print("Taps matched per app: " + ", ".join(f"{a} {'/'.join(v)}" for a, v in sorted(taps.items())) + "\n")
    print("Errors: " + ("none" if not errors else "; ".join(f"{a} round {n} {k}: {e}" for a, n, k, e in errors)) + "\n")


if __name__ == "__main__":
    main(sys.argv[1])
