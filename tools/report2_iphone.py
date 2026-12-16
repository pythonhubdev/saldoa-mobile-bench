#!/usr/bin/env python3
"""Summarise bench2_iphone.py runs (a real iPhone, XCTest metrics): a Markdown table and one chart.

    .toolchains/venv/bin/python tools/report2_iphone.py results/ios2/raw/iphone1.jsonl --title "iPhone 15 Pro Max" --out results/ios2/iphone-run1

Medians over every measured iteration of every round. CPU per tap is the iteration's app CPU time divided by its
taps (8) or flings (4): work, not latency. Hitch time ratio is XCTest's: milliseconds of hitch per second of the
measured block. XCTest gives no input-to-frame latency on a phone, so there are no P50/P95/P99 tap times here.
"""
import argparse, json, statistics as st
from collections import defaultdict
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from report2 import NAMES
from report2_ios import INK, MUTED, GRID, BAR, MARK  # noqa

PROFILE = {"dartnative"}


def label(a): return NAMES.get(a, a) + (" (profile)" if a in PROFILE else "")


def summarise(paths):
    vals = defaultdict(lambda: defaultdict(list)); rounds = defaultdict(int)
    for path in paths:
        for line in open(path):
            r = json.loads(line)
            if r["exit"] != 0: continue
            rounds[r["app"]] += 1
            for m in r["metrics"]:
                name = m["metric"].split(" (")[0]
                vals[r["app"]][(m["test"], name)] += m["values"]
    med = lambda xs: st.median(xs) if xs else float("nan")
    out = {}
    for a, v in vals.items():
        g = lambda t, n: med(v[(t, n)])
        out[a] = {
            "rounds": rounds[a],
            "launch_ms": g("testLaunch", "Duration") * 1000,
            "eye_cpu": g("testHome", "CPU Time") * 1000 / 8, "eye_hitch": g("testHome", "Hitch Time Ratio"),
            "chip_cpu": g("testChips", "CPU Time") * 1000 / 8, "chip_hitch": g("testChips", "Hitch Time Ratio"),
            "chip_hitches": g("testChips", "Number of Hitches") / 8,
            "fling_cpu": g("testFling", "CPU Time") * 1000 / 4, "fling_hitch": g("testFling", "Hitch Time Ratio"),
            "fling_hitches": g("testFling", "Number of Hitches") / 4,
            "home_mb": g("testHome", "Absolute Memory Physical") / 1024, "activity_mb": g("testFling", "Absolute Memory Physical") / 1024,
            "peak_mb": max(g(t, "Memory Peak Physical") for t in ("testHome", "testChips", "testFling")) / 1024,
        }
    return out


def add_frames(s, path):
    """Instruments frame pass (bench2_iphone_trace.py): hitches and hitch time per second, by phase, summed over rounds."""
    acc = defaultdict(lambda: defaultdict(float))
    for line in open(path):
        r = json.loads(line)
        if r["exit"] != 0 or r["app"] not in s: continue
        for ph in ("eye", "chips", "fling"):
            v = r["phases"][ph]
            acc[r["app"]][ph + "_s"] += v["seconds"]; acc[r["app"]][ph + "_hms"] += v["hitch_ms"]; acc[r["app"]][ph + "_n"] += v["hitches"]
    for a, v in acc.items():
        for ph, key in (("eye", "eye"), ("chips", "chip"), ("fling", "fling")):
            s[a][key + "_hitch"] = v[ph + "_hms"] / v[ph + "_s"]  # ms of hitch per second, as Apple reports it
            s[a][key + "_hitches"] = v[ph + "_n"]


def order(s): return sorted(s, key=lambda a: s[a]["chip_cpu"])


def table(s):
    head = ["App", "Welcome: cold launch (ms)", "Home: CPU per eye tap (ms)", "Activity: CPU per chip tap (ms)",
            "Activity: CPU per fling (ms)", "Activity: chip hitch time (ms/s)", "Activity: fling hitch time (ms/s)",
            "Memory on Home / after Activity flings (MB)", "Peak memory (MB)", "Rounds"]
    rows = ["| " + " | ".join(head) + " |", "|" + "---|" * len(head)]
    for a in order(s):
        v = s[a]
        rows.append(f"| {label(a)} | {v['launch_ms']:.0f} | {v['eye_cpu']:.1f} | {v['chip_cpu']:.1f} | "
                    f"{v['fling_cpu']:.0f} | {v['chip_hitch']:.1f} | {v['fling_hitch']:.1f} | {v['home_mb']:.0f} / {v['activity_mb']:.0f} | {v['peak_mb']:.0f} | {v['rounds']} |")
    return "\n".join(rows)


def chart(s, title, path, footnote):
    o = list(reversed(order(s)))
    panels = [
        ("Welcome: cold launch (ms)", ["launch_ms"], "XCTest launch metric: process start to first frame. Median."),
        ("Home: CPU per eye tap (ms)", ["eye_cpu"], "App CPU time per hide/show tap. Work, not latency."),
        ("Activity: CPU per filter chip tap (ms)", ["chip_cpu"], "Each tap rebuilds the 10,000-row list."),
        ("Activity: CPU per fling (ms)", ["fling_cpu"], "App CPU time per fling."),
        ("Activity: chip hitch time (ms per s)", ["chip_hitch"], "Instruments: time frames ran late while tapping chips."),
        ("Activity: fling hitch time (ms per s)", ["fling_hitch"], "Instruments: time frames ran late while flinging."),
        ("Memory (MB, physical)", ["home_mb", "activity_mb"], "On Home, and on Activity after the flings."),
        ("Peak memory (MB)", ["peak_mb"], "Highest physical footprint in any test."),
    ]
    plt.rcParams.update({"font.family": "Helvetica", "font.size": 10, "axes.edgecolor": GRID, "text.color": INK,
                         "axes.labelcolor": MUTED, "xtick.color": MUTED, "ytick.color": INK})
    fig, axes = plt.subplots(2, 4, figsize=(26, 11), dpi=180)
    legends = {"eye_hitch": "Home eye taps", "chip_hitch": "Activity chips", "fling_hitch": "Activity flings",
               "home_mb": "On Home", "activity_mb": "After Activity flings"}
    colors = [BAR, MARK, "#0B3A75"]
    for ax, (name, keys, note) in zip(axes.flat, panels):
        ax.set_title(name, loc="left", fontsize=12, fontweight="bold", color=INK, pad=24)
        ax.text(0, 1.03, note, transform=ax.transAxes, fontsize=8.5, color=MUTED, va="bottom")
        ax.grid(axis="x", color=GRID, linewidth=0.8); ax.set_axisbelow(True)
        for side in ("top", "right", "left"): ax.spines[side].set_visible(False)
        y = list(range(len(o)))
        ax.set_yticks(y, [label(a) for a in o])
        h = 0.6 / len(keys)
        for k, (key, color) in enumerate(zip(keys, colors)):
            off = (k - (len(keys) - 1) / 2) * -h
            vals = [s[a][key] for a in o]
            ax.barh([v + off for v in y], vals, height=h * 0.9, color=color, label=legends.get(key))
            for yy, v in zip(y, vals): ax.text(v, yy + off, f" {v:.0f}" if v >= 10 else f" {v:.1f}" if v >= 0.1 or v == 0 else f" {v:.2f}", va="center", fontsize=7.5, color=INK)
        if len(keys) > 1: ax.legend(frameon=False, loc="lower right", fontsize=8.5)
        top = max(s[a][k] for a in o for k in keys)
        ax.set_xlim(0, (top or 1) * 1.25)
    fig.suptitle(title, x=0.01, ha="left", fontsize=15, fontweight="bold")
    fig.text(0.01, 0.925, "Lower is better everywhere. Each panel names the screen it was measured on. Release builds, except where marked. "
             "Apps ordered by CPU per filter chip tap.\nCPU is work, not latency: XCTest gives no tap-to-frame times on a phone. XCTest's hitch metric read 0 for every app, so hitch time comes from one Instruments Animation Hitches pass per app."
             + ("\n" + footnote if footnote else ""), fontsize=9.5, color=MUTED)
    fig.tight_layout(rect=(0, 0, 1, 0.9), h_pad=4, w_pad=3)
    fig.savefig(path, facecolor="white")


def main():
    a = argparse.ArgumentParser(); a.add_argument("paths", nargs="+"); a.add_argument("--title", default="iPhone")
    a.add_argument("--note", default=""); a.add_argument("--out", required=True); a.add_argument("--exclude", default="")
    a.add_argument("--frames", required=True, help="bench2_iphone_trace.py output"); a = a.parse_args()
    s = summarise(a.paths)
    for x in filter(None, a.exclude.split(",")): s.pop(x, None)
    add_frames(s, a.frames)
    Path(a.out + ".md").write_text(f"# {a.title}\n\n" + table(s) + "\n")
    Path(a.out + ".json").write_text(json.dumps(s, indent=1))
    chart(s, a.title, a.out + ".png", a.note)
    print(table(s))


if __name__ == "__main__": main()
