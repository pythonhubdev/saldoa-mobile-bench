#!/usr/bin/env python3
"""v3 iPhone report from tools/v3/bench3_iphone.py output: only rows marked valid (every check passed).

    .toolchains/venv/bin/python tools/v3/report3_iphone.py <run name>

Writes results/v3/ios/<out>-report.md and <out>-summary.json. Same statistics and tie rule as Android
(METHODOLOGY-v3.md): medians over every measured value of every round, IQR of the per-round medians; two apps tie
when their medians are under one 120 Hz refresh (8.3 ms) apart for display-time metrics (launch to content, hitch time), or when
their per-round IQRs overlap. Tied apps share a group letter; no order is claimed inside a group.
Section headings and rows use the Android report's format, so rank3_android.py ranks this report too.
"""
import json, sys
from collections import defaultdict
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
NAMES = {"flutter": "Flutter", "dartnative": "DartNative", "reactnative": "React Native", "loom": "RN + Loom",
         "lynx": "Lynx", "nsh": "NSH (TS)", "nshrust": "NSH (Rust)", "nitroui": "NitroUI", "one": "One",
         "whisker": "Whisker", "rune": "Rune"}
P = 8.3


def load(out, kind):
    rows = [json.loads(l) for l in open(ROOT / f"results/v3/ios/raw/{out}-{kind}.jsonl")]
    valid = {}
    for r in rows:  # the last valid row of each (round, app)
        if r.get("valid"): valid[(r["round"], r["app"])] = r
    return rows, valid


def stat(per_round):
    """per_round: {round: [values]} -> median of all values, IQR of per-round medians, rounds."""
    allv = [v for vs in per_round.values() for v in vs]
    if not allv: return None
    meds = [float(np.median(vs)) for vs in per_round.values() if vs]
    return {"median": float(np.median(allv)), "q1": float(np.percentile(meds, 25)), "q3": float(np.percentile(meds, 75)),
            "n": len(meds), "values": len(allv)}


def groups(items, time_metric):
    out, letter, lead = [], 0, None
    for app, s in items:
        if lead is None: lead = s
        else:
            tie = (time_metric and s["median"] - lead["median"] < P) or (s["q1"] <= lead["q3"])
            if not tie: letter += 1; lead = s
        out.append((app, s, "ABCDEFGHIJKLMNOP"[letter]))
    return out


def fmt(v, d): return f"{v:,.{d}f}"


def table(title, note, unit, per_app, time_metric, d=0):
    items = sorted(((a, s) for a, s in per_app.items() if s), key=lambda kv: kv[1]["median"])
    md = [f"### {title}", f"*{note} Unit: {unit}. Lower is better.*", "",
          "| Group | App | Median | IQR (per round) | Rounds |", "| --- | --- | --- | --- | --- |"]
    for a, s, g in groups(items, time_metric):
        md.append(f"| {g} | {NAMES[a]} | **{fmt(s['median'], d)}** | {fmt(s['q1'], d)}–{fmt(s['q3'], d)} | {s['n']} |")
    for a in sorted(set(NAMES) - {a for a, _ in items}):
        if a in per_app: md.append(f"| | {NAMES[a]} | not measured | | |")
    return "\n".join(md) + "\n"


def main():
    if len(sys.argv) < 2: sys.exit("usage: report3_iphone.py <run name>")
    out = sys.argv[1]
    if out == "iphone-v3": sys.exit("iphone-v3 (22-23 December) used the earlier measures; its report is kept as written (script: git show 19af1e7:tools/v3/report3_iphone.py)")
    mrows, mval = load(out, "metrics"); frows, fval = load(out, "frames")
    apps = sorted({a for _, a in mval} | {a for _, a in fval}, key=lambda a: list(NAMES).index(a))

    def metric(test, name, scale=1.0):
        per = {}
        for a in apps:
            pr = defaultdict(list)
            for (r, app), row in mval.items():
                if app != a: continue
                for m in row["metrics"]:
                    if m["test"] == test and m["metric"].split(" (")[0] == name: pr[r] += [v * scale for v in m["values"]]
            per[a] = stat(pr)
        return per

    def frames(phase, key):
        per = {}
        for a in apps:
            pr = defaultdict(list)
            for (r, app), row in fval.items():
                if app != a: continue
                v = row["phases"][phase]
                pr[r].append(v["hitch_ms"] / v["seconds"] if key == "hitch_rate" else v[key])
            per[a] = stat(pr)
        return per

    def video(fn):
        """One value per round from the frame pass's cable recording; None (not measured) is left out."""
        per = {}
        for a in apps:
            pr = defaultdict(list)
            for (r, app), row in fval.items():
                if app != a: continue
                v = fn(row, row.get("video") or {})
                if v is not None: pr[r].append(v)
            per[a] = stat(pr)
        return per

    def per_moving_s(row, v):
        return row["phases"]["fling"]["hitch_ms"] / v["fling_moving_s"] if v.get("fling_moving_s") else None

    def scaled(key, k=1.0): return video(lambda row, v: None if v.get(key) is None else v[key] * k)

    # METHODOLOGY-v3-ios.md, amendments of 26 and 31 December: CPU and XCTest's launch metric are gone; launch to content,
    # blank rows, hitch time per second of motion and memory after returning Home are in.
    sec = [
        ("1. Launch to content", [("Launch to Welcome drawn", "Launch command to the first recorded frame where Welcome is drawn.", "ms", scaled("launch_to_welcome_ms"), True, 0)]),
        ("2. Eye toggle smoothness", [("Hitch time, eye taps", "Instruments hitches of the app, ms of hitch per s.", "ms/s", frames("eye", "hitch_rate"), True, 1)]),
        ("3. Filter chip smoothness", [("Hitch time, chip taps", "Instruments hitches of the app, ms of hitch per s.", "ms/s", frames("chips", "hitch_rate"), True, 1)]),
        ("4. Fling smoothness", [("Hitch time per second of motion, flings", "Instruments hitches of the app, divided by the time the list was moving.", "ms/s", video(per_moving_s), True, 1)]),
        ("5. Blank rows", [("Frames with a blank row, flings", "Share of recorded fling frames showing the magenta sentinel.", "%", scaled("fling_blank_frame_share", 100), False, 1)]),
        ("6. Memory", [("Peak memory, Activity flings", "Physical footprint peak.", "MB", metric("testFling", "Memory Peak Physical", 1 / 1024), False, 0),
                       ("Memory after Activity flings", "Physical footprint.", "MB", metric("testFling", "Absolute Memory Physical", 1 / 1024), False, 0),
                       ("Memory after returning Home", "Physical footprint 10 s after going back to Home.", "MB", metric("testHomeAfterActivity", "Absolute Memory Physical", 1 / 1024), False, 0)]),
        # No number in the heading: shown, and left out of rank3_android.py's ranking.
        ("Shown, not ranked", [("First screen change to Welcome drawn", "From the first frame of the launch animation; leaves out the time the launch command takes to reach the phone.", "ms", scaled("screen_change_to_welcome_ms"), True, 0),
                               ("Largest blank area in a fling frame", "Blank pixel rows of the recording at a third of full size (the list is about 850 tall).", "px rows", scaled("fling_blank_lines_max"), False, 0),
                               ("Recording interval while the list moves", "Median time between recorded frames; 8.3 ms is every refresh.", "ms", video(lambda row, v: (v.get("fling_capture_interval_moving_ms") or {}).get("median")), False, 1),
                               ("Recording gaps while the list moves", "Intervals over twice the median.", "gaps", scaled("fling_capture_gaps"), False, 0)]),
    ]
    seeds = sorted({str(r.get("seed")) for r in mrows + frows})
    md = [f"# v3 iPhone: iPhone 15 Pro Max, {len({r for r, _ in fval})} rounds", "",
          "Generated by `tools/v3/report3_iphone.py` from `results/v3/ios/raw/" + out + "-*.jsonl`; only passes that met every",
          "check (METHODOLOGY-v3-ios.md) are used. Groups: apps whose medians are under 8.3 ms apart (display-time",
          f"metrics) or whose per-round IQRs overlap share a letter. App order shuffled per round, seed {', '.join(seeds)}.", ""]
    for h, tabs in sec:
        md.append(f"## {h}\n")
        for t in tabs: md.append(table(*t))
    # Repeats, launch dropouts, phone state
    md.append("## Repeats, launch dropouts and phone state\n")
    md.append("| App | Timing passes (valid / attempts) | Frame passes (valid / attempts) | Empty launch runs (extra) | Thermal at start (0 = nominal) | Battery range (%) |")
    md.append("| --- | --- | --- | --- | --- | --- |")
    for a in apps:
        ma = [r for r in mrows if r["app"] == a]; fa = [r for r in frows if r["app"] == a]
        empt = sum(r.get("launch_empty_runs", 0) for r in ma)
        th = sorted({r.get("state", {}).get("thermal") for r in ma + fa} - {None})
        bat = [r.get("state", {}).get("battery") for r in ma + fa if r.get("state", {}).get("battery") is not None]
        md.append(f"| {NAMES[a]} | {sum(1 for r in ma if r.get('valid'))} / {len(ma)} | {sum(1 for r in fa if r.get('valid'))} / {len(fa)} | "
                  f"{empt} | {th} | {min(bat) if bat else '–'}–{max(bat) if bat else '–'} |")
    md.append("\nThermal state at the end of each accepted pass (0 nominal, 1 fair; every pass started at 0), by round:\n")
    md.append("| App | Timing passes | Frame passes |"); md.append("| --- | --- | --- |")
    for a in apps:
        ends = lambda val: " ".join(str(val[k].get("state_after", {}).get("thermal", "?")) for k in sorted(val) if k[1] == a)
        md.append(f"| {NAMES[a]} | {ends(mval)} | {ends(fval)} |")
    md.append("\nEvery repeat and its reason:\n")
    for kind, r in sorted([("timing", r) for r in mrows] + [("frame", r) for r in frows], key=lambda kr: kr[1]["time"]):
        if not r.get("valid"):
            md.append(f"- {r['time'][11:19]}, round {r['round']}, {NAMES[r['app']]}, {kind} pass, attempt {r['attempt']}"
                      f"{' (make-up)' if r.get('makeup') else ''}: {r.get('discarded') or '; '.join(r.get('errors') or ['failed'])[:240]}")
    (ROOT / f"results/v3/ios/{out}-report.md").write_text("\n".join(md) + "\n")
    (ROOT / f"results/v3/ios/{out}-summary.json").write_text(json.dumps({t[0]: t[3] for _, tabs in sec for t in tabs}, indent=1))
    print("\n".join(md))


if __name__ == "__main__": main()
