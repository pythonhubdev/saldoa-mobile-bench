#!/usr/bin/env python3
"""Benchmark v3, Android: tables (one per metric, labelled with its screen) and charts from the samples file.

    .toolchains/venv/bin/python tools/v3/report3_android.py mi11xpro-v3 [--drag mi11xpro-v3-drag]

Writes results/v3/android/<out>-report.md, <out>-summary.json and charts/*.png. Medians with the IQR of the
per-round values; tail percentiles over every sample of every round. Tie rule (METHODOLOGY-v3.md): a gap under one
refresh (8.3 ms) for time metrics, or overlapping per-round IQRs, is a tie; tied apps share a group letter.
"""
import os, argparse, json, sys
from collections import defaultdict
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
P = 1000 / float(os.environ.get("REFRESH_HZ", 120))  # tie threshold: one refresh
NAMES = {"flutter": "Flutter", "dartnative": "DartNative", "reactnative": "React Native", "loom": "RN + Loom",
         "lynx": "Lynx", "nsh": "NSH (TS)", "nshrust": "NSH (Rust)", "nitroui": "NitroUI", "one": "One",
         "whisker": "Whisker", "rune": "Rune"}
LOST_MS, LOST_DP = 100, 400  # a fling the app did not act on: list moved under 100 ms (trace) or 400 dp (video)
LABEL = {}  # app -> suffix such as " (profile)", from --labels


def pct(xs, p):
    xs = [x for x in xs if x is not None]
    if not xs: return None
    s = sorted(xs); return s[min(len(s) - 1, max(0, int(np.ceil(p / 100 * len(s))) - 1))]


def q(xs):
    xs = [x for x in xs if x is not None]
    if not xs: return None
    return {"median": float(np.median(xs)), "q1": float(np.percentile(xs, 25)), "q3": float(np.percentile(xs, 75)), "n": len(xs)}


def fmt(v, d=0):
    return "–" if v is None else f"{v:,.{d}f}"


def groups(rows, time_metric):
    """rows: [(app, stat dict)] sorted best first. Assigns tie-group letters."""
    out, letter, lead = [], 0, None
    for app, st in rows:
        if st is None: out.append((app, st, "")); continue
        if lead is None: lead = st
        else:
            tie = (time_metric and st["median"] - lead["median"] < P) or (st["q1"] <= lead["q3"])
            if not tie: letter += 1; lead = st
        out.append((app, st, "ABCDEFGHIJKLMNOP"[letter]))
    return out


def table(title, screen, unit, per_app, time_metric=True, decimals=0, extra=None, note=""):
    rows = sorted(per_app.items(), key=lambda kv: (kv[1] is None, kv[1]["median"] if kv[1] else 0))
    md = [f"### {title}", f"*Screen: {screen}. Unit: {unit}. Lower is better.* {note}", "",
          "| Group | App | Median | IQR (per round) | n |" + ("".join(f" {h} |" for h in extra[0]) if extra else ""),
          "| --- | --- | --- | --- | --- |" + (" --- |" * len(extra[0]) if extra else "")]
    for app, st, g in groups(rows, time_metric):
        e = "".join(f" {x} |" for x in extra[1].get(app, [""] * len(extra[0]))) if extra else ""
        if st is None: md.append(f"| | {NAMES[app]}{LABEL.get(app, '')} | not measured | | |{e}"); continue
        md.append(f"| {g} | {NAMES[app]}{LABEL.get(app, '')} | **{fmt(st['median'], decimals)}** | {fmt(st['q1'], decimals)}–{fmt(st['q3'], decimals)} | {st['n']} |{e}")
    return "\n".join(md) + "\n"


def chart(path, title, unit, per_app, log=False):
    import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
    items = sorted([(a, s) for a, s in per_app.items() if s], key=lambda kv: kv[1]["median"])
    if not items: return
    fig, ax = plt.subplots(figsize=(7.5, 0.42 * len(items) + 1.3), dpi=200)
    y = np.arange(len(items))[::-1]
    for yi, (a, s) in zip(y, items):
        ax.plot([s["q1"], s["q3"]], [yi, yi], color="#7FBFA6", lw=6, solid_capstyle="butt")
        ax.plot([s["median"]], [yi], "o", color="#00724F", ms=6)
        ax.text(s["q3"], yi, f"  {s['median']:,.1f}", va="center", fontsize=8, color="#0E0D0B")
    ax.set_yticks(y); ax.set_yticklabels([NAMES[a] + LABEL.get(a, "") for a, _ in items], fontsize=9)
    ax.set_xlabel(unit + " (lower is better; dot = median, bar = IQR across rounds)", fontsize=8)
    ax.set_title(title, fontsize=10, loc="left")
    if log: ax.set_xscale("log")
    for sp in ("top", "right"): ax.spines[sp].set_visible(False)
    ax.grid(axis="x", color="#E6E3D9", lw=0.6); ax.set_axisbelow(True)
    fig.tight_layout(); fig.savefig(path); plt.close(fig)


def main():
    a = argparse.ArgumentParser(); a.add_argument("out"); a.add_argument("--drag"); a.add_argument("--labels", default="{}")
    a.add_argument("--extra", action="append", default=[], help="more samples files (e.g. re-measured runs) to add")
    a.add_argument("--drop-lost", action="store_true", help="leave out flings the app did not act on (list moved < 100 ms / < 400 dp)")
    a.add_argument("--exclude", help="JSON file {run: reason}: runs left out of the tables, listed with the reason")
    a = a.parse_args(); LABEL.update(json.loads(a.labels))
    base = ROOT / "results/v3/android"; charts = base / ("charts" if a.out.startswith("mi") else f"charts-{a.out}" + ("-droplost" if a.drop_lost else "")); charts.mkdir(parents=True, exist_ok=True)
    rows = [json.loads(l) for l in open(base / f"raw/{a.out}-samples.jsonl")]
    if a.drag: rows += [json.loads(l) for l in open(base / f"raw/{a.drag}-samples.jsonl")]
    excl = json.load(open(a.exclude)) if a.exclude else {}
    rows = [r for r in rows if r.get("run") not in excl or r.get("warmup") or r.get("repeated_because")]
    for x in a.extra: rows += [json.loads(l) for l in open(base / f"raw/{x}-samples.jsonl")]
    rows = [r for r in rows if not r.get("warmup") and not r.get("repeated_because") and (r.get("round") or 0) >= 0]
    by = defaultdict(lambda: defaultdict(list))  # app -> type -> runs
    for r in rows: by[r["app"]][r["type"]].append(r)
    apps = sorted(by)
    run4 = any(r.get("cold_start_video_ms") is not None for r in rows)  # iQOO run 4: cold start from video
    phone = "iQOO Z6 Pro" if a.out.startswith("iqoo") else "Mi 11X Pro"
    S, md = {}, [f"# Benchmark v3, Android: {phone} ({a.out})", "",
                 "Generated by `tools/v3/report3_android.py` from `raw/" + a.out + "-samples.jsonl`. Method: METHODOLOGY-v3.md. "
                 f"Every table: lower is better; apps in the same **group** are tied (gap under {P:.1f} ms, one refresh, or overlapping "
                 "per-round IQRs), so no order is claimed inside a group.", ""]
    problems, seg_note = [], []
    for app in apps:
        for t, runs in by[app].items():
            for r in runs:
                extra_seg = r.get("type") == "dragrec" and "pointer segments" in (r.get("error") or "") and \
                    (r.get("drag_segments_found") or 0) > len(r.get("drag_lag_ms") or []) and all(x is not None for x in (r.get("drag_lag_ms") or [None]))
                if extra_seg: seg_note.append(r["run"]); continue
                if r.get("error") or r.get("analysis_error"):
                    problems.append(f"- {NAMES[app]} {r['run']}: {(r.get('error') or r.get('analysis_error'))[-300:]}")

    def per_round(t, key, f=lambda v: v):
        return {app: q([f(r.get(key)) for r in by[app][t] if r.get(key) is not None]) for app in apps}

    def tap_table(key_first, key_settled, video_first, title, screen, fname):
        first = {app: [x for r in by[app]["timed"] for x in (r.get(key_first) or [])] for app in apps}
        settled = {app: [x for r in by[app]["recorded"] for x in (r.get(key_settled) or [])] for app in apps}
        vfirst = {app: [x for r in by[app]["recorded"] for x in (r.get(video_first) or [])] for app in apps}
        rnd = {app: q([float(np.median(r[key_first])) for r in by[app]["timed"] if r.get(key_first)]) for app in apps}
        rnd2 = {app: q([float(np.median(r[key_settled])) for r in by[app]["recorded"] if r.get(key_settled)]) for app in apps}
        ex = (["P95", "P99", "Video: first change P50", "Video: settled P50 / P95 / P99"],
              {app: [fmt(pct(first[app], 95)), fmt(pct(first[app], 99)), fmt(pct(vfirst[app], 50)),
                     f"{fmt(pct(settled[app], 50))} / {fmt(pct(settled[app], 95))} / {fmt(pct(settled[app], 99))}"] for app in apps})
        S[fname] = {"first": rnd, "settled": rnd2}
        chart(charts / f"{fname}-first.png", f"{title}: lift to first frame showing the change", "ms", rnd)
        chart(charts / f"{fname}-settled.png", f"{title}: lift to last change (250 ms still)", "ms", rnd2)
        return table(f"{title}: finger lift to first presented frame (a)", screen, "ms; median of per-round medians", rnd, extra=ex) + "\n" + \
            table(f"{title}: finger lift to settled (b, from video)", screen, "ms; median of per-round medians", rnd2)

    md.append("## 1. Cold start to content\n")
    if run4:
        offp = base / f"raw/{a.out}-launchoffset.json"; off = json.load(open(offp)) if offp.exists() else {}
        for r in rows:
            if r.get("cold_start_video_ms") is not None and off.get(r["run"]) is not None:
                r["cold_start_video_from_startup_ms"] = r["cold_start_video_ms"] - off[r["run"]]
        st = per_round("recorded", "cold_start_video_from_startup_ms" if off else "cold_start_video_ms"); S["cold_start"] = st
        chart(charts / "cold-start.png", "Cold start to Welcome (video)", "ms", st)
        md.append(table("Cold start to the first frame showing Welcome (video)", "Welcome",
                        "ms from Android's startup start (Perfetto), screen-recorded runs" if off else "ms from the launch command", st))
        md.append("Run 4 reads cold start from the recorded runs' video (METHODOLOGY-v3, addendum of 26 Dec 10:55 and analysis "
                  "note of 16:30): launch command to the first frame where Welcome is drawn over its background. The other "
                  "readings below are shown for reference and are not ranked.\n")
        md.append("## Cold start: other readings (not ranked)\n")
        for key, t, title, unit in (("welcome_complete_video_ms", "recorded", "Cold start to Welcome complete (video; includes Welcome's fade-in)", "ms from the launch command"),
                                    ("cold_start_ms", "timed", "Android's startup end (Perfetto android_startups, the \"Displayed\" time)", "ms"),
                                    ("cold_start_marker_ms", "timed", "First display frame at or after the Welcome marker", "ms from Perfetto startup start")):
            st2 = per_round(t, key); S[key] = st2
            md.append(table(title, "Welcome", unit, st2))
        st = None
    else:
        st = per_round("timed", "cold_start_ms"); S["cold_start"] = st
    if st is not None:
        chart(charts / "cold-start.png", "Cold start to Welcome content", "ms", st)
        md.append(table("Cold start to first Welcome frame", "Welcome", "ms from Perfetto startup start", st))
        md.append("React Native and NSH (TS) log their Welcome marker from JS after Welcome is already on screen (checked on "
                  "the recorded runs' video), so the pre-registered rule (first frame at or after the marker) waited for a later, "
                  "unrelated frame. The table above uses each app's first presented frame; for every other app the two are "
                  "identical or within one frame. The pre-registered values are kept below and are not used in the ranking.\n")
        st2 = per_round("timed", "cold_start_marker_ms"); S["cold_start_marker"] = st2
        md.append(table("Cold start, as pre-registered (first frame at or after the Welcome marker)", "Welcome", "ms from Perfetto startup start", st2))
    md.append("## 2. Cold start to first working tap\n")
    st = per_round("firsttap", "first_working_tap_ms"); S["first_tap"] = st
    chart(charts / "first-working-tap.png", "Cold start to first working tap (Log in every 50 ms)", "ms", st)
    md.append(table("Cold start to first Home frame, tapping Log in every 50 ms", "Welcome → Home", "ms from Perfetto startup start", st))
    md.append("## 3. Screen change\n")
    for key, title, screen in (("login_to_home_ms", "Log in → complete Home", "Welcome → Home"),
                               ("tab_to_activity_ms", "Activity tab → complete Activity (first open, 10,000 rows)", "Home → Activity")):
        st = per_round("timed", key); S[key] = st
        chart(charts / f"{key}.png", title, "ms from finger lift", st)
        md.append(table(title, screen, "ms from finger lift", st))
    md.append("## 4. Tap to response\n")
    md.append(tap_table("eye_first_ms", "eye_settled_ms", "eye_video_first_ms", "Hide amounts (eye) toggle", "Home", "tap-eye"))
    md.append(tap_table("chip_first_ms", "chip_settled_ms", "chip_video_first_ms", "Filter chip", "Activity", "tap-chip"))

    scen = ["f3k", "f8k", "f15k", "burst8k"]
    sname = {"f3k": "Fling ~3,000 dp/s", "f8k": "Fling ~8,000 dp/s", "f15k": "Fling ~15,000 dp/s", "burst8k": "Burst of 5 flings", "drag": "Slow drag"}
    md.append("## 5. Blank rows (recorded runs; sentinel magenta)\n")
    for sc in scen:
        share = {}; extra = {}
        for app in apps:
            runs = by[app]["recorded"]
            ok = lambda m: m and "blank_share" in m and not (a.drop_lost and (m.get("distance_dp") or 0) < LOST_DP)
            per = [m for r in runs for m in ((r.get("scenarios") or {}).get(sc) or []) if ok(m)]
            rr = [float(np.mean([m["blank_share"] for m in ((r.get("scenarios") or {}).get(sc) or []) if ok(m)]) * 100)
                  for r in runs if any(ok(m) for m in ((r.get("scenarios") or {}).get(sc) or []))]
            share[app] = q(rr)
            extra[app] = [fmt(max([m["worst_rows"] for m in per], default=None), 2),
                          fmt(np.median([m["blank_rowms_per_s"] for m in per]) if per else None, 1),
                          fmt(np.median([m["distance_dp"] for m in per]) if per else None),
                          fmt(np.median([m["peak_dp_per_s"] for m in per if m.get("peak_dp_per_s")]) if per else None)]
        S[f"blank-{sc}"] = share
        chart(charts / f"blank-{sc}.png", f"Blank rows: share of scrolling time with any blank ({sname[sc]})", "% of scrolling time", share)
        md.append(table(f"{sname[sc]}: share of scrolling time with any blank", "Activity", "% of time", share, time_metric=False, decimals=1,
                        extra=(["Worst frame (rows)", "Blank row·ms per s (median)", "Distance (dp, median)", "Peak speed (dp/s, median)"], extra)))
    md.append("## 6. Late frames (timed runs; " + ("FrameTimeline display frames" if run4 else "SurfaceFlinger present times") + ")\n")
    for sc in scen + ["drag"]:
        share = {}; extra = {}
        for app in apps:
            runs = by[app]["timed"]
            rr, ivs, longest, hitch = [], [], [], []
            for r in runs:
                d = (r.get("scenarios") or {}).get(sc)
                if not d: continue
                ms = [m for m in d["motions"] if m and not (a.drop_lost and m["motion_ms"] < LOST_MS)]
                if not ms: continue
                n_late = sum(m["late_share"] * m["frames"] for m in ms); n = sum(m["frames"] for m in ms)
                rr.append(n_late / n * 100); ivs += d["intervals"]; longest += [m["longest_ms"] for m in ms]
                hitch.append(sum(m["hitch_ms_per_s"] * m["motion_ms"] for m in ms) / sum(m["motion_ms"] for m in ms))
            share[app] = q(rr)
            extra[app] = [fmt(max(longest, default=None), 1), fmt(np.median(longest) if longest else None, 1),
                          fmt(np.median(hitch) if hitch else None, 1), fmt(pct(ivs, 95), 1), fmt(pct(ivs, 99), 1)]
        S[f"late-{sc}"] = share
        chart(charts / f"late-{sc}.png", f"Late frames: share of refreshes late ({sname[sc]})", "% of refreshes", share)
        md.append(table(f"{sname[sc]}: share of refreshes late", "Activity", "% of refreshes", share, time_metric=False, decimals=1,
                        extra=(["Longest stall (ms, max)", "Longest stall (ms, median)", "Hitch time (ms/s)", "P95 interval (ms)", "P99 interval (ms)"], extra)))
    md.append("## 7. Drag lag\n")
    lag = {app: q([float(np.median([x for x in r["drag_lag_ms"] if x is not None])) for r in by[app]["dragrec"]
                   if any(x is not None for x in (r.get("drag_lag_ms") or []))]) for app in apps}
    qp = {app: [fmt(pct([x for r in by[app]["timed"] for x in (((r.get("scenarios") or {}).get("drag") or {}).get("queue_to_present_ms") or [])], 50), 1),
                fmt(pct([x for r in by[app]["timed"] for x in (((r.get("scenarios") or {}).get("drag") or {}).get("queue_to_present_ms") or [])], 95), 1)] for app in apps}
    S["drag_lag"] = lag
    chart(charts / "drag-lag.png", "Drag lag: finger (pointer location) to list content", "ms", lag)
    md.append(table("Slow drag: gap between finger and content", "Activity", "ms (gap / drag speed)", lag,
                    extra=(["Cross-check: buffer queue→present P50 (ms)", "P95 (ms)"], qp)))
    md.append("## 8. Memory\n")
    peak = per_round("timed", "pss_fling_mb", lambda v: max(v) if v else None)
    after = per_round("timed", "pss_after_mb")
    S["pss_peak"] = peak; S["pss_after"] = after
    chart(charts / "memory-peak.png", "Memory: PSS peak during flings", "MB", peak)
    md.append(table("PSS peak during flings", "Activity", "MB", peak, time_metric=False, decimals=0))
    md.append(table("PSS 10 s after the last fling", "Activity", "MB", after, time_metric=False, decimals=0))
    # Flings the app did not act on (all apps, same rule), reported whether or not they are left out above
    lost = []
    for app in apps:
        for sc in scen:
            nt = sum(1 for r in by[app]["timed"] for m in (((r.get("scenarios") or {}).get(sc) or {}).get("motions") or []) if m and m["motion_ms"] < LOST_MS)
            nr = sum(1 for r in by[app]["recorded"] for m in (((r.get("scenarios") or {}).get(sc)) or []) if m and (m.get("distance_dp") or 0) < LOST_DP)
            if nt or nr: lost.append(f"| {NAMES[app]} | {sname[sc]} | {nt} of {sum(len(((r.get('scenarios') or {}).get(sc) or {}).get('motions') or []) for r in by[app]['timed'])} | {nr} of {sum(len(((r.get('scenarios') or {}).get(sc)) or []) for r in by[app]['recorded'])} |")
    md.append("## Flings the app did not act on\n")
    md.append(f"A fling counts as not acted on when the list moved for under {LOST_MS} ms (timed runs, trace) or under {LOST_DP} dp "
              "(recorded runs, video); the stroke itself is 455 dp. " + ("These flings are **left out** of sections 5 and 6 above." if a.drop_lost
              else "These flings are **included** in sections 5 and 6 above, as measured.") + "\n")
    md.append("| App | Test | Timed runs | Recorded runs |\n| --- | --- | --- | --- |\n" + ("\n".join(lost) if lost else "| none | | | |") + "\n")
    # Run conditions
    md.append("## Run conditions\n")
    allr = [r for r in rows]
    temps = [r.get("battery_temp_c") for r in allr if r.get("battery_temp_c")]
    md.append(f"- Runs: {len(allr)}; battery temperature {min(temps, default=0):.1f}–{max(temps, default=0):.1f} °C; "
              f"thermal waits: {sum(1 for r in allr if (r.get('thermal_wait_s') or 0) > 0)}; host 1-min load "
              f"{min((r.get('host_load_1m') or 0) for r in allr):.1f}–{max((r.get('host_load_1m') or 0) for r in allr):.1f}.")
    flags = [r["run"] for r in allr if r.get("home_frame_before_marker")]
    if flags: md.append(f"- First-working-tap runs where Home's frame was presented before its marker was logged (last frame before the marker used): {', '.join(flags)}")
    sync = [(r["run"], r.get("sync_matched_share"), r.get("sync_isolated_share")) for r in allr if r["type"] == "recorded"]
    if sync: md.append(f"- Video↔trace sync: median share of app presents matched by a video frame (±2.5 ms) {np.median([s[1] or 0 for s in sync]):.2f}; isolated tap frames matched (±4 ms) {np.median([s[2] or 0 for s in sync]):.2f}.")
    if excl: md.append(f"- Runs left out of the tables, with the reason: " + "; ".join(f"{k} ({v})" for k, v in sorted(excl.items())) + (f". Re-measured in the same rounds: {', '.join(a.extra)}." if a.extra else ". Not re-measured yet."))
    if seg_note: md.append(f"- Drag runs where the video showed one more pointer-coloured segment than drags (the last 6 are the drags; their values match the runs without it): {', '.join(seg_note)}.")
    if problems: md.append(f"- Runs not in the tables (the analyser could not use them; each is in the samples file with its reason): {len(problems)}. The n column shows each app's rounds.")
    suffix = "-droplost" if a.drop_lost else ""
    (base / f"{a.out}-report{suffix}.md").write_text("\n".join(md) + "\n")
    json.dump(S, open(base / f"{a.out}-summary{suffix}.json", "w"), indent=1)
    print("wrote", base / f"{a.out}-report{suffix}.md")


if __name__ == "__main__": main()
