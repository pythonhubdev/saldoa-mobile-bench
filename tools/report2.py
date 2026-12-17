#!/usr/bin/env python3
"""Summarise bench2_android.py runs: a Markdown table and one chart per kind of device.

    .toolchains/venv/bin/python tools/report2.py results/android2/raw/emu1.jsonl --title "Android emulator" --out results/android2/emulator

Every number pools all rounds. Percentiles are nearest-rank. "Round spread" is the lowest and highest of the
per-round medians: if two apps' spreads overlap, their order is not settled by this run.
"""
import argparse, json, statistics as st
from collections import defaultdict
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

NAMES = {"flutter": "Flutter", "reactnative": "React Native", "loom": "RN + Loom", "nitroui": "NitroUI", "one": "One",
         "dartnative": "DartNative", "nsh": "NSH (TS)", "nshrust": "NSH (Rust)", "whisker": "Whisker", "exact": "Exact"}
# Apps measured from a profile build, not release: DartNative's free licence tier refuses a release build at launch.
PROFILE = {"dartnative"}


def label(a): return NAMES.get(a, a) + (" (profile)" if a in PROFILE else "")


HZ = 60  # the display rate the run was measured at (--hz)


def pct(xs, p):
    if not xs: return float("nan")
    s = sorted(xs); return s[min(len(s) - 1, max(0, round(p / 100 * len(s) + .5) - 1))]


def load(paths):
    rows = defaultdict(list)
    for path in paths:
        for line in open(path):
            r = json.loads(line)
            if "error" not in r and r.get("input_events_ok"): rows[r["app"]].append(r)
    return rows


def summarise(rows):
    out = {}
    for app, rs in rows.items():
        taps = [x for r in rs for x in r["eye_ms"] + r["chip_ms"]]
        build = [x for r in rs for x in r["eye_to_queue_ms"] + r["chip_to_queue_ms"]]
        fl = [x for r in rs for x in r["fling_gaps_ms"]]
        dr = [x for r in rs for x in r["drag_gaps_ms"]]
        fl_frames = sum(len(r["fling_gaps_ms"]) for r in rs)
        dr_frames = sum(len(r["drag_gaps_ms"]) for r in rs)
        fl_drop = sum(sum(r["fling_dropped"]) for r in rs)
        dr_drop = sum(sum(r["drag_dropped"]) for r in rs)
        per_round = [st.median(r["eye_ms"] + r["chip_ms"]) for r in rs]
        eye = [x for r in rs for x in r["eye_ms"]]
        chip = [x for r in rs for x in r["chip_ms"]]
        out[app] = {
            "eye_p50": pct(eye, 50), "eye_p95": pct(eye, 95), "eye_p99": pct(eye, 99),
            "chip_p50": pct(chip, 50), "chip_p95": pct(chip, 95), "chip_p99": pct(chip, 99),
            "rounds": len(rs), "tap_n": len(taps),
            "tap_p50": pct(taps, 50), "tap_p95": pct(taps, 95), "tap_p99": pct(taps, 99),
            "tap_round_lo": min(per_round), "tap_round_hi": max(per_round),
            "build_p50": pct(build, 50), "build_p95": pct(build, 95),
            "login_p50": st.median(r["login_to_home_ms"] for r in rs if r.get("login_to_home_ms")),
            "tab_p50": st.median(r["tab_to_activity_ms"] for r in rs if r.get("tab_to_activity_ms")),
            "fling_p50": pct(fl, 50), "fling_p95": pct(fl, 95), "fling_p99": pct(fl, 99), "fling_max": max(fl),
            # Missed: share of the frames the display wanted that the app did not deliver.
            "fling_missed_pct": 100 * fl_drop / (fl_frames + fl_drop), "fling_dropped_per": fl_drop / sum(len(r["fling_dropped"]) for r in rs),
            "fling_frames_per": st.median(f for r in rs for f in r["fling_frames"]),
            "drag_p95": pct(dr, 95), "drag_p99": pct(dr, 99), "drag_missed_pct": 100 * dr_drop / (dr_frames + dr_drop),
            "launch_p50": st.median(r["launch_ms"] for r in rs if r.get("launch_ms")),
            # CPU per tap / fling (app process, all threads), recorded from the second phone run on.
            **({k: st.median(r[k] for r in rs) for k in ("eye_cpu_ms", "chip_cpu_ms", "fling_cpu_ms")} if all("eye_cpu_ms" in r for r in rs) else {}),
            "pss_home": st.median(r["home_pss_mb"] for r in rs), "pss_scrolled": st.median(r["scrolled_pss_mb"] for r in rs),
        }
    return out


def table(s):
    """Each column names the screen it is measured on."""
    order = sorted(s, key=lambda a: s[a]["tap_p95"])
    h = ("| App | Welcome: cold launch | Welcome to Home: Log in | Home: eye tap P50 / P95 / P99 (ms) | Home to Activity: tab "
         "| Activity: filter chip tap P50 / P95 / P99 (ms) | Activity: fling frame interval P50 / P95 / P99 (ms) | Activity: fling frames missed "
         "| Activity: drag frames missed | Both taps: input to frame queued P50 / P95 | Memory on Home / after Activity scrolling (MB PSS) | Rounds |")
    lines = [h, "|" + "---|" * (h.count("|") - 1)]
    for a in order:
        x = s[a]
        lines.append(
            f"| {label(a)} | {x['launch_p50']:.0f} ms | {x['login_p50']:.0f} ms "
            f"| {x['eye_p50']:.1f} / {x['eye_p95']:.1f} / {x['eye_p99']:.1f} | {x['tab_p50']:.0f} ms "
            f"| {x['chip_p50']:.1f} / {x['chip_p95']:.1f} / {x['chip_p99']:.1f} "
            f"| {x['fling_p50']:.1f} / {x['fling_p95']:.1f} / {x['fling_p99']:.1f} | {x['fling_missed_pct']:.1f}% ({x['fling_dropped_per']:.1f} per fling) "
            f"| {x['drag_missed_pct']:.1f}% | {x['build_p50']:.1f} / {x['build_p95']:.1f} | {x['pss_home']:.0f} / {x['pss_scrolled']:.0f} | {x['rounds']} |")
    return "\n".join(lines)


INK, MUTED, GRID, BAR, MARK = "#1f1f1f", "#6b6b6b", "#e6e6e6", "#84b9f3", "#1757ac"


def chart(s, title, path, footnote=""):
    order = sorted(s, key=lambda a: s[a]["tap_p95"])
    labels = [label(a) for a in order]
    panels = [
        ("Welcome: cold launch (ms)", "launch_p50", "Launch intent to Welcome's first frame. Median."),
        ("Screen changes (ms)", "screens", "Welcome to Home (Log in), Home to Activity (tab). Median."),
        ("Home: eye tap to update (ms)", "eye", "Hide/show amounts. P50 bar, P95 and P99 ticks."),
        ("Activity: filter chip to update (ms)", "chip", "Rebuilds the 10,000-row list. P50, P95, P99."),
        ("Activity: fling frame interval (ms)", "fling", f"{1000 / HZ:.1f} ms is every frame on time at {HZ:g} Hz."),
        ("Activity: fling frames missed (%)", "fling_missed_pct", "Frames the display wanted that never came."),
        ("Home: memory (MB PSS)", "pss_home", "After Log in. Median."),
        ("Activity: memory after scrolling (MB PSS)", "pss_scrolled", "Median."),
    ]
    plt.rcParams.update({"font.family": "Helvetica", "font.size": 10, "axes.edgecolor": GRID, "text.color": INK,
                         "axes.labelcolor": MUTED, "xtick.color": MUTED, "ytick.color": INK})
    fig, axes = plt.subplots(2, 4, figsize=(20, 3.2 + 0.9 * len(order)), dpi=200)
    y = list(range(len(order)))[::-1]
    for ax, (name, key, note) in zip(axes.flat, panels):
        ax.set_title(name, loc="left", fontsize=12, fontweight="bold", color=INK, pad=24)
        ax.text(0, 1.03, note, transform=ax.transAxes, fontsize=8.5, color=MUTED, va="bottom")
        ax.grid(axis="x", color=GRID, linewidth=0.8); ax.set_axisbelow(True)
        for sp in ("top", "right", "left"): ax.spines[sp].set_visible(False)
        ax.set_yticks(y, labels); ax.tick_params(axis="y", length=0)
        if key in ("tap", "fling", "eye", "chip"):
            p50 = [s[a][f"{key}_p50"] for a in order]
            ax.barh(y, p50, height=0.5, color=BAR, label="P50")
            ax.scatter([s[a][f"{key}_p95"] for a in order], y, marker="|", s=260, linewidths=2.2, color=MARK, label="P95", zorder=3)
            ax.scatter([s[a][f"{key}_p99"] for a in order], y, marker="|", s=260, linewidths=2.2, color=INK, label="P99", zorder=3)
            for yy, a in zip(y, order):
                ax.text(s[a][f"{key}_p99"], yy + 0.3, f" {s[a][f'{key}_p50']:.1f} / {s[a][f'{key}_p95']:.1f} / {s[a][f'{key}_p99']:.1f}", fontsize=8, color=MUTED, va="center")
            if key == "fling": ax.axvline(1000 / HZ, color=MUTED, linewidth=1, linestyle=(0, (2, 2)))
            ax.legend(loc="upper right", bbox_to_anchor=(1, -0.09), frameon=False, fontsize=8, ncols=3)
            ax.set_xlim(0, max(s[a][f"{key}_p99"] for a in order) * 1.35)
        elif key == "screens":
            ax.barh([v + 0.13 for v in y], [s[a]["login_p50"] for a in order], height=0.26, color=BAR, label="Log in to Home")
            ax.barh([v - 0.13 for v in y], [s[a]["tab_p50"] for a in order], height=0.26, color=MARK, label="Tab to Activity")
            ax.legend(loc="upper right", bbox_to_anchor=(1, -0.09), frameon=False, fontsize=8, ncols=2)
        else:
            vals = [s[a][key] for a in order]
            ax.barh(y, vals, height=0.5, color=BAR)
            for yy, v in zip(y, vals): ax.text(v, yy, f" {v:.1f}" if v < 10 else f" {v:.0f}", va="center", fontsize=8.5, color=INK)
            ax.set_xlim(0, max(max(vals) * 1.2, 1))
    fig.suptitle(title, x=0.01, ha="left", fontsize=15, fontweight="bold")
    fig.text(0.01, 0.925, "Lower is better everywhere. Apps ordered by P95 tap latency (both screens pooled). Each panel names the screen it was measured on. Release builds, except where marked. See METHODOLOGY.md for what these numbers can and cannot say." + (("\n" + footnote) if footnote else ""),
             fontsize=9.5, color=MUTED)
    fig.tight_layout(rect=(0, 0, 1, 0.91), h_pad=4, w_pad=3)
    fig.savefig(path, facecolor="white")


def main():
    a = argparse.ArgumentParser(); a.add_argument("paths", nargs="+"); a.add_argument("--title", default="Android emulator")
    a.add_argument("--out", required=True); a.add_argument("--hz", type=float, default=60)
    a.add_argument("--note", default=""); a = a.parse_args()
    global HZ; HZ = a.hz
    s = summarise(load(a.paths))
    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    Path(a.out + ".md").write_text(f"# {a.title}\n\n" + table(s) + "\n")
    Path(a.out + ".json").write_text(json.dumps(s, indent=1))
    chart(s, a.title, a.out + ".png", a.note)
    print(table(s))


if __name__ == "__main__": main()
