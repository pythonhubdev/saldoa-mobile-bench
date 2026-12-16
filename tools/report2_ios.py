#!/usr/bin/env python3
"""Summarise bench2_ios.py runs (iOS Simulator): a Markdown table and one chart.

    .toolchains/venv/bin/python tools/report2_ios.py results/ios2/raw/sim1.jsonl --title "iOS Simulator" --out results/ios2/simulator-run1

Medians over every launch and session. Launch drops each app's first launch of a round (n = 0) only if asked.
CPU per tap is the phase's CPU divided by its taps (8) or flings (12): a measure of work, not of latency.
Screen changes include XCTest's own tap dispatch (a few hundred ms, the same for every app), so only differences
between apps mean anything.
"""
import argparse, json, statistics as st
from collections import defaultdict
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from report2 import NAMES

INK, MUTED, GRID, BAR, MARK = "#1A1A1A", "#6B6B6B", "#E4E4E4", "#86B8F2", "#1F5FBF"


def med(xs):
    xs = [x for x in xs if x is not None]
    return st.median(xs) if xs else float("nan")


def summarise(paths):
    launches, sessions, builds = defaultdict(list), defaultdict(list), {}
    for path in paths:
        for line in open(path):
            r = json.loads(line)
            builds[r["app"]] = r.get("build", "release")
            if r["kind"] == "launch": launches[r["app"]].append(r)
            elif r["kind"] == "session" and r.get("alive"): sessions[r["app"]].append(r)
    out = {}
    for app in sessions:
        L, S = launches[app], sessions[app]
        out[app] = {
            "build": builds[app], "rounds": len(S), "launches": len(L),
            "launch_ms": med(r["launch_ms"] for r in L), "welcome_mb": med(r["welcome_footprint_mb"] for r in L),
            "login_ms": med(r.get("login_to_home_ms") for r in S), "tab_ms": med(r.get("tab_to_activity_ms") for r in S),
            "eye_cpu": med(r["eye_cpu_ms"] / 8 for r in S), "chip_cpu": med(r["chips_cpu_ms"] / 8 for r in S),
            "fling_cpu": med(r["fling_cpu_ms"] / 12 for r in S), "scrolled_mb": med(r.get("scrolled_footprint_mb") for r in S),
        }
    return out


def label(app, s): return NAMES.get(app, app) + (" (debug)" if s[app]["build"] == "debug" else "")


def table(s):
    head = ["App", "Build", "Welcome: cold launch (ms)", "Memory on Welcome (MB)", "Welcome to Home: Log in (ms)", "Home to Activity: tab (ms)",
            "Home: CPU per eye tap (ms)", "Activity: CPU per chip tap (ms)", "Activity: CPU per fling (ms)", "Memory after Activity scrolling (MB)", "Rounds"]
    rows = ["| " + " | ".join(head) + " |", "|" + "---|" * len(head)]
    for a in sorted(s, key=lambda a: s[a]["launch_ms"]):
        v = s[a]
        rows.append(f"| {NAMES.get(a, a)} | {v['build']} | {v['launch_ms']:.0f} | {v['welcome_mb']:.0f} | {v['login_ms']:.0f} | {v['tab_ms']:.0f} | "
                    f"{v['eye_cpu']:.1f} | {v['chip_cpu']:.1f} | {v['fling_cpu']:.0f} | {v['scrolled_mb']:.0f} | {v['rounds']} |")
    return "\n".join(rows)


def chart(s, title, path):
    order = sorted(s, key=lambda a: s[a]["launch_ms"], reverse=True)
    panels = [
        ("Welcome: cold launch (ms)", ["launch_ms"], "Process start to the Welcome marker. Median."),
        ("Screen changes (ms)", ["login_ms", "tab_ms"], "Log in to Home, tab to Activity. Includes XCTest's tap dispatch."),
        ("Memory (MB, physical footprint)", ["welcome_mb", "scrolled_mb"], "On Welcome, and after the Activity flings."),
        ("Home: CPU per eye tap (ms)", ["eye_cpu"], "App CPU time per tap. Work, not latency."),
        ("Activity: CPU per chip tap (ms)", ["chip_cpu"], "Each tap rebuilds the 10,000-row list."),
        ("Activity: CPU per fling (ms)", ["fling_cpu"], "App CPU time per fling."),
    ]
    plt.rcParams.update({"font.family": "Helvetica", "font.size": 10, "axes.edgecolor": GRID, "text.color": INK,
                         "axes.labelcolor": MUTED, "xtick.color": MUTED, "ytick.color": INK})
    fig, axes = plt.subplots(2, 3, figsize=(19, 10), dpi=200)
    legends = {"login_ms": "Log in to Home", "tab_ms": "Tab to Activity", "welcome_mb": "On Welcome", "scrolled_mb": "After scrolling"}
    for ax, (name, keys, note) in zip(axes.flat, panels):
        ax.set_title(name, loc="left", fontsize=12, fontweight="bold", color=INK, pad=24)
        ax.text(0, 1.03, note, transform=ax.transAxes, fontsize=8.5, color=MUTED, va="bottom")
        ax.grid(axis="x", color=GRID, linewidth=0.8); ax.set_axisbelow(True)
        for side in ("top", "right", "left"): ax.spines[side].set_visible(False)
        y = list(range(len(order)))
        ax.set_yticks(y, [label(a, s) for a in order])
        h = 0.5 / len(keys)
        for k, (key, color) in enumerate(zip(keys, [BAR, MARK])):
            off = (k - (len(keys) - 1) / 2) * -h
            vals = [s[a][key] for a in order]
            ax.barh([v + off for v in y], vals, height=h * 0.95, color=color, label=legends.get(key))
            for yy, v in zip(y, vals): ax.text(v, yy + off, f" {v:.0f}" if v >= 10 else f" {v:.1f}", va="center", fontsize=8, color=INK)
        if len(keys) > 1: ax.legend(frameon=False, loc="lower right", fontsize=8.5)
        ax.set_xlim(0, max(s[a][k] for a in order for k in keys) * 1.2)
    fig.suptitle(title, x=0.01, ha="left", fontsize=15, fontweight="bold")
    fig.text(0.01, 0.925, "Lower is better. The Simulator is a Mac process: no frame metrics, and only the order of apps means anything. "
             "Flutter can only run a debug (JIT) build here, so its row is not comparable. Exact could not be built for the Simulator; DartNative's debug build stops drawing after its first frame there.",
             fontsize=9.5, color=MUTED)
    fig.tight_layout(rect=(0, 0, 1, 0.91), h_pad=4, w_pad=3)
    fig.savefig(path, facecolor="white")


def main():
    a = argparse.ArgumentParser(); a.add_argument("paths", nargs="+"); a.add_argument("--title", default="iOS Simulator")
    a.add_argument("--out", required=True); a = a.parse_args()
    s = summarise(a.paths)
    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    Path(a.out + ".md").write_text(f"# {a.title}\n\n" + table(s) + "\n")
    Path(a.out + ".json").write_text(json.dumps(s, indent=1))
    chart(s, a.title, a.out + ".png")
    print(table(s))


if __name__ == "__main__": main()
