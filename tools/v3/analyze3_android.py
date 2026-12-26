#!/usr/bin/env python3
"""Benchmark v3, Android: turns the runs collected by bench3_android.py into samples (METHODOLOGY-v3.md).

    .toolchains/venv/bin/python tools/v3/analyze3_android.py mi11xpro-v3 [--only RUN_ID ...] [--jobs 6]

Writes results/v3/android/raw/<out>-samples.jsonl: one line per run with every sample (not just summaries).
"""
import argparse, json, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
P = 1000 / float(os.environ.get("REFRESH_HZ", 120))  # refresh period, ms (Mi 120 Hz; iQOO run: REFRESH_HZ=90)
DP = 2.2
ROW_PX = 65 * DP  # 143 px
# Video analysis at half resolution (540 x 1200).
W, H = 540, 1200
STATUS = 80 // 2                         # status bar, excluded from change detection
BUTTON = (960 // 2, 1740 // 2, 1900 // 2)  # HyperOS floating button at the right edge: x from, y from, y to (excluded)
LIST_Y = (440 // 2, 2240 // 2)           # list area (below the filter chips, above the tab bar), all apps
LIST_X = (100 // 2, 950 // 2)


def package(app): return "com.saldoa.bench.whisker" if app == "whisker" else f"in.saldoa.bench.{app}"


# ---------------------------------------------------------------- trace

def read_trace(path, pkg):
    from perfetto.trace_processor import TraceProcessor
    tp = TraceProcessor(trace=str(path))
    q = lambda s: list(tp.query(s))
    lay = f"layer_name like '%{pkg}%' and layer_name not like '%Splash%'"
    presents = sorted({int(r.t) for r in q(f"select to_monotonic(ts) t from frame_slice where name='PresentFenceSignaled' and {lay}")})
    # Per buffer: queued (app) -> presented (display), for buffer stuffing.
    qp = q(f"""select f.layer_name l, f.frame_number n, min(to_monotonic(f.ts)) q from frame_slice f
              where f.name='Queue' and {lay.replace('layer_name', 'f.layer_name')} group by 1, 2""")
    pp = {(r.l, r.n): r.t for r in q(f"select layer_name l, frame_number n, min(to_monotonic(ts)) t from frame_slice where name='PresentFenceSignaled' and {lay} group by 1, 2")}
    queue_present = sorted((int(r.q), (pp[(r.l, r.n)] - r.q) / 1e6) for r in qp if (r.l, r.n) in pp)
    present_source = "layer"
    if not presents:
        # The iQOO's SurfaceFlinger writes no per-layer frame data (android.surfaceflinger.frame is registered but
        # empty). Fall back to FrameTimeline's display frames: one per screen update, ending when it is presented.
        # Only the app moves during a measured segment (Pointer location is off in timed runs), so these are the
        # app's presents. Queue-to-present (buffer stuffing) is then not measured.
        presents = sorted({int(r.t) for r in q("select to_monotonic(ts) + dur t from actual_frame_timeline_slice "
                                               "where layer_name is null and dur > 0")})
        present_source = "display_frames"
    events = [(r.name, int(r.t)) for r in q(
        "select s.name, to_monotonic(s.ts) t from slice s join thread_track tt on s.track_id = tt.id "
        f"join thread using(utid) join process p using(upid) where p.name = '{pkg}' and s.name like 'deliverInputEvent%' order by s.ts")]
    try:
        q("INCLUDE PERFETTO MODULE android.startup.startups")
        st_rows = q(f"select to_monotonic(ts) t, dur from android_startups where package = '{pkg}' order by ts")
        st = [int(r.t) for r in st_rows]; st_dur = [r.dur / 1e6 for r in st_rows]
    except Exception:
        st = []; st_dur = []
    try:
        jank = q(f"""select a.jank_type j, count(*) n from actual_frame_timeline_slice a join process p using(upid)
                     where p.name = '{pkg}' group by 1""")
        jank = {r.j: r.n for r in jank}
    except Exception:
        jank = {}
    tp.close()
    # Gestures: input events (own timestamps) with no gap over 150 ms are one gesture; first = DOWN, last = UP.
    evs = sorted({(int(m.group(1)), t) for n, t in events if (m := re.search(r"eventTimeNano=(\d+)", n))})
    gestures, start = [], 0
    for i in range(1, len(evs) + 1):
        if i == len(evs) or evs[i][0] - evs[i - 1][0] > 150e6:
            g = evs[start:i]; gestures.append({"down": g[0][0], "down_rx": g[0][1], "up": g[-1][0], "up_rx": g[-1][1], "n": len(g)})
            start = i
    return {"presents": presents, "present_source": present_source, "startup_dur_ms": st_dur, "queue_present": queue_present, "gestures": gestures, "startup": st, "jank": jank}


def first_at(presents, t):
    return next((p for p in presents if p >= t), None)


def first_after(presents, t):
    return next((p for p in presents if p > t), None)


def motion_intervals(presents, start, end):
    """Present intervals of one motion: from the first present after `start` until the app is still for 250 ms
    or `end`. Returns (intervals ms, motion duration ms)."""
    ps = [p for p in presents if start < p <= end]
    out = []
    for a, b in zip(ps, ps[1:]):
        if b - a > 250e6: break
        out.append((b - a) / 1e6)
    return out


def late_stats(intervals):
    if not intervals: return None
    n = [max(1, round(i / P)) for i in intervals]
    dur = sum(intervals)
    return {"late_share": sum(k - 1 for k in n) / sum(n), "longest_ms": max(intervals),
            "hitch_ms_per_s": sum(i - P for i in intervals if i > 1.5 * P) / (dur / 1000) if dur else 0,
            "motion_ms": dur, "frames": len(intervals) + 1}


def pct(xs, p):
    if not xs: return None
    s = sorted(xs); return s[min(len(s) - 1, max(0, int(np.ceil(p / 100 * len(s))) - 1))]


def merge_split(gs, durations):
    """Run 4 (METHODOLOGY-v3, analysis note of 26 Dec 2026): match the scripted steps (their stroke durations, in
    order) to the trace's gesture groups. A group shorter than its step whose next group starts within the step's
    duration + 200 ms is the same stroke, split because the app took no input for over 150 ms: merge them. Scripted
    strokes are at least 243 ms apart (the burst), so separate strokes are never merged."""
    out, i = [], 0
    for d in durations:
        if i >= len(gs): break
        g = dict(gs[i]); i += 1
        while i < len(gs) and (g["up"] - g["down"]) / 1e6 < d - 20 and (gs[i]["down"] - g["down"]) / 1e6 < d + 200:
            n = gs[i]; g.update(up=n["up"], up_rx=n["up_rx"], n=g["n"] + n["n"]); g["merged"] = g.get("merged", 0) + 1; i += 1
        out.append(g)
    return out + list(gs[i:])


def analyze_timed(log, tr):
    out = {}
    pres, gs, mk = tr["presents"], tr["gestures"], log.get("markers", {})
    if tr.get("present_source") == "display_frames":  # run 4
        g = log["gestures"]
        gs = merge_split(gs, [40] * (2 * g["taps"] + 2) + [f["ms"] for f in g["flings"]] + [d["ms"] for d in g["drags"]])
    origin = tr["startup"][0] if tr["startup"] else None
    out["startup_origin"] = "perfetto" if origin else "launch_cmd"
    origin = origin or log.get("launch_cmd_ns")
    if "welcome_ready" in mk:
        # As pre-registered: first frame at or after welcome_ready. React Native and NSH (TS) log the marker from JS
        # after Welcome is already on screen (checked on the recorded runs' video), so this waits for an unrelated
        # later frame. Headline value (deviation, see README): the app's first presented frame, which shows Welcome
        # in every app; it equals the pre-registered value wherever no frame precedes the marker.
        w = first_at(pres, mk["welcome_ready"])
        out["cold_start_marker_ms"] = (w - origin) / 1e6 if w else None
        f = first_at(pres, origin)
        out["cold_start_ms"] = (f - origin) / 1e6 if f else None
        if tr.get("present_source") == "display_frames":
            # Run 4 (iQOO): display frames include the launcher's launch animation, so "the app's first presented
            # frame" cannot be told apart. Cold start is Android's own startup end (android_startups: the first frame
            # of the app's window, the "Displayed" time). METHODOLOGY-v3, amendment of 26 Dec 2026.
            out["cold_start_first_display_frame_ms"] = out["cold_start_ms"]
            out["cold_start_ms"] = tr["startup_dur_ms"][0] if tr.get("startup_dur_ms") else None
        out["frames_before_welcome_marker"] = sum(1 for p in pres if origin <= p < mk["welcome_ready"])
    taps = log["gestures"]["taps"]
    nf = len(log["gestures"]["flings"]); nd = len(log["gestures"]["drags"])
    expected = 1 + taps + 1 + taps + nf + nd
    out["gestures_seen"] = len(gs); out["gestures_expected"] = expected
    if len(gs) < expected:
        out["error"] = f"saw {len(gs)} gestures, expected {expected}"; return out
    gs = gs[:expected]
    login, eyes, tab, chips = gs[0], gs[1:1 + taps], gs[1 + taps], gs[2 + taps:2 + 2 * taps]
    moves = gs[2 + 2 * taps:]
    if "home_ready" in mk:
        f = first_at(pres, max(mk["home_ready"], login["up_rx"])); out["login_to_home_ms"] = f and (f - login["up"]) / 1e6
    if "activity_ready" in mk:
        f = first_at(pres, max(mk["activity_ready"], tab["up_rx"])); out["tab_to_activity_ms"] = f and (f - tab["up"]) / 1e6
    for name, evs in (("eye", eyes), ("chip", chips)):
        out[f"{name}_first_ms"] = [(f - e["up"]) / 1e6 for e in evs if (f := first_after(pres, e["up_rx"])) and f - e["up"] < 2e9]
    # Late frames per scenario.
    kinds = [g["kind"] for g in log["gestures"]["flings"]] + ["drag"] * nd
    per = {}
    for i, (g, k) in enumerate(zip(moves, kinds)):
        end = moves[i + 1]["down"] if i + 1 < len(moves) else g["down"] + 4e9
        iv = motion_intervals(pres, g["down"], end)
        d = per.setdefault(k, {"intervals": [], "motions": []})
        d["intervals"] += iv; d["motions"].append(late_stats(iv)); d.setdefault("input_events", []).append(g["n"])
        if k == "drag":
            qp = [v for t, v in tr["queue_present"] if g["down"] <= t <= g["up"]]
            d.setdefault("queue_to_present_ms", []).extend(qp)
    out["scenarios"] = per
    out["frametimeline_jank"] = tr["jank"]
    return out


def analyze_firsttap(log, tr):
    pres, mk = tr["presents"], log.get("markers", {})
    origin = tr["startup"][0] if tr["startup"] else log.get("launch_cmd_ns")
    out = {"startup_origin": "perfetto" if tr["startup"] else "launch_cmd"}
    if "home_ready" in mk:
        f = first_at(pres, mk["home_ready"])
        if f is None or f - mk["home_ready"] > 1e9:
            # No app frame after the marker: the frame that showed Home was presented before its marker was logged
            # (the marker can lag a busy UI thread). Take the last frame before the marker, and flag it.
            f = max((p for p in pres if p < mk["home_ready"]), default=None); out["home_frame_before_marker"] = True
        out["first_working_tap_ms"] = f and (f - origin) / 1e6
    if "welcome_ready" in mk:
        w = first_at(pres, mk["welcome_ready"]); out["welcome_ms"] = w and (w - origin) / 1e6
    return out


# ---------------------------------------------------------------- video

def video_frames(path):
    """Yields (pts seconds, frame HxWx3 uint8) at half resolution."""
    pts = [float(x) for x in subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries",
           "frame=pts_time", "-of", "csv=p=0", str(path)], capture_output=True, text=True).stdout.split() if x.strip()]
    pr = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(path), "-fps_mode", "passthrough", "-vf", f"scale={W}:{H}",
                           "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    n = W * H * 3
    for t in pts:
        buf = pr.stdout.read(n)
        if len(buf) < n: break
        yield t, np.frombuffer(buf, np.uint8).reshape(H, W, 3)
    pr.stdout.close(); pr.wait()


def signature(f):
    """Block-averaged grey of the list area: one row per pixel line, 24 columns."""
    g = f[LIST_Y[0]:LIST_Y[1], LIST_X[0]:LIST_X[1]].astype(np.float32).mean(axis=2)
    w = g.shape[1] // 24 * 24
    return g[:, :w].reshape(g.shape[0], 24, -1).mean(axis=2)


def best_shift(a, b, guess, span):
    """Vertical shift s (half-res px) with b[y] ~ a[y + s]: content moved up by s. Searches guess +/- span."""
    h = a.shape[0]; best = (1e18, 0)
    for s in range(int(guess) - span, int(guess) + span + 1):
        if abs(s) > h - 200: continue
        if s >= 0: d = np.abs(a[s:] - b[:h - s])
        else: d = np.abs(a[:h + s] - b[-s:])
        c = d.mean()
        if c < best[0]: best = (c, s)
    return best[1], best[0]


def scan_video(path, pointer=False):
    """Per frame: pts, changed pixels (vs previous frame), blank lines in the list, content shift, pointer y."""
    rows = []; prev = None; psig = None; guess = 0
    mask = np.ones((H, W), bool); mask[:STATUS] = False; mask[BUTTON[1]:BUTTON[2], BUTTON[0]:] = False
    for t, f in video_frames(path):
        r = {"t": t}
        if prev is not None:
            d = np.abs(f.astype(np.int16) - prev).sum(axis=2) > 36
            r["changed"] = int((d & mask).sum())
        else: r["changed"] = W * H
        L = f[LIST_Y[0]:LIST_Y[1], LIST_X[0]:LIST_X[1]]
        mag = (L[:, :, 0] > 190) & (L[:, :, 1] < 90) & (L[:, :, 2] > 190)
        r["blank_lines"] = int((mag.mean(axis=1) >= 0.5).sum())
        sig = signature(f)
        if pointer:
            # Pointer location draws a yellow velocity segment that starts at the finger (x = 540, the drag column).
            col = f[STATUS:, 266:275].astype(np.int16)
            yel = ((col[:, :, 0] > 200) & (col[:, :, 1] > 200) & (col[:, :, 2] < 150)).any(axis=1)
            ys = np.where(yel)[0]
            r["yellow"] = (float((ys.min() + STATUS) * 2), float((ys.max() + STATUS) * 2)) if len(ys) >= 3 else None
            r["sig"] = sig.astype(np.float16)
        if psig is not None and r["changed"] > 200:
            s, c = best_shift(psig, sig, guess, 24)
            if c > 6:  # prediction failed: full search
                s, c = best_shift(psig, sig, 0, 300)
            r["shift"] = s * 2; r["shift_cost"] = round(float(c), 2); guess = s
        else:
            r["shift"] = 0; guess = 0
        if t < THUMB_UNTIL: r["thumb"] = f[::4, ::4].mean(axis=2).astype(np.uint8)  # run 4's cold start from video
        rows.append(r); prev = f.astype(np.int16); psig = sig
    return rows


THUMB_UNTIL = 15.0
NAV = 60 // 4  # gesture bar at the bottom (thumb rows), excluded with the status bar


def welcome_ref(app):
    """The app's Welcome reference screenshot (taken at rest before the run), as a thumb like scan_video's."""
    from PIL import Image
    p = ROOT / "results/v3/android/data/iqoo-ref" / f"{app}-1welcome.png"
    if not p.exists(): return None
    im = np.asarray(Image.open(p).convert("RGB").resize((W, H), Image.BILINEAR))
    return im[::4, ::4].mean(axis=2).astype(np.uint8)


def welcome_from_video(rows, t_lc, t_login, app):
    """Run 4 cold start (METHODOLOGY-v3 addendum of 26 Dec 10:55 and analysis note of 16:30): from the launch command
    to the first video frame that shows the Welcome screen. Welcome's "ink" is every pixel of its reference screenshot
    that differs from the screen's background colour by over 30 grey levels (logo, text, buttons). A frame shows
    Welcome when the screen is Welcome's background apart from its ink (share of non-background pixels within 5 points
    of the settled Welcome frame's) and the ink is drawn (median ink pixel at least 10 % of the way from background to
    its reference value). Welcome fades in (about 100-450 ms, by app), so a second time is kept: the first frame from
    which at least 98 % of the ink stays within 30 levels of the reference until Log in ("Welcome complete")."""
    ref = welcome_ref(app)
    th = [r for r in rows if "thumb" in r and t_lc < r["t"] < t_login - 0.03]
    if ref is None or len(th) < 3: return {}
    ref = ref.astype(np.float32)
    m = np.ones(ref.shape, bool); m[:STATUS // 2 + 1] = False; m[-NAV:] = False
    bg = float(np.bincount(ref[m].astype(int).ravel()).argmax())
    ink = m & (np.abs(ref - bg) > 30)
    if ink.sum() < 50: return {}
    nonbg, opac, near = [], [], []
    for r in th:
        x = r["thumb"].astype(np.float32)
        nonbg.append(float((np.abs(x - bg)[m] > 30).mean()))
        opac.append(float(np.median(np.clip((x[ink] - bg) / (ref[ink] - bg), 0, 1.2))))
        near.append(float((np.abs(x - ref)[ink] <= 30).mean()))
    out = {"welcome_ink_px": int(ink.sum()), "welcome_settled_ink_share": near[-1]}
    first = next((i for i in range(len(th)) if nonbg[i] <= nonbg[-1] + 0.05 and opac[i] >= 0.1), None)
    if first is not None: out["cold_start_video_ms"] = (th[first]["t"] - t_lc) * 1000
    last_bad = max((i for i, x in enumerate(near) if x < 0.98), default=-1)
    if last_bad + 1 < len(th): out["welcome_complete_video_ms"] = (th[last_bad + 1]["t"] - t_lc) * 1000
    return out


def sync(rows, tr, log):
    """Offset (ns) mapping video time to the trace's monotonic clock. Every frame the app presents is also a frame of
    the recording, so the right offset is the one that puts a video frame next to (within 2.5 ms of) the most app
    presents. Searched coarse to fine around the launch command (recording starts ~1.5 s before it). Returns
    (offset, share of app presents matched)."""
    pres = np.array(tr["presents"], dtype=np.float64)
    vt = np.array([r["t"] for r in rows]) * 1e9
    if not len(pres) or len(vt) < 10: return None, None
    # Isolated presents (a tap's single frame: nothing else within 60 ms) fix which refresh is which; continuous
    # motion alone is ambiguous by whole refreshes.
    iso = np.array([p for i, p in enumerate(pres) if (i == 0 or p - pres[i - 1] > 60e6) and (i == len(pres) - 1 or pres[i + 1] - p > 60e6)])
    def score(off, P, tol):
        if not len(P): return 0.0
        x = vt + off; k = np.clip(np.searchsorted(x, P), 1, len(x) - 1)
        return float((np.minimum(np.abs(x[k] - P), np.abs(x[k - 1] - P)) < tol).mean())
    lc = (log.get("markers") or {}).get("launch_cmd") or pres[0]
    grid = np.arange(lc - 4e9, lc + 1e9, 1e6)
    best = max(((score(o, iso, 4e6) + 0.5 * score(o, pres, 2.5e6), o) for o in grid), key=lambda x: x[0])
    best = max(((score(o, pres, 2.5e6), o) for o in np.arange(best[1] - 4e6, best[1] + 4e6, 2.5e5)), key=lambda x: x[0])
    log["_sync_iso"] = score(best[1], iso, 4e6)
    return int(best[1]), best[0]


def tap_from_video(rows, off, up_ns):
    """(a) first frame that changes after the finger lift; (b) the last change before 250 ms of stillness."""
    t_up = (up_ns - off) / 1e9
    ch = [r["t"] for r in rows if r["t"] > t_up and r["changed"] > 150]
    if not ch or ch[0] - t_up > 2: return None, None
    last = ch[0]
    for t in ch[1:]:
        if t - last > 0.25: break
        last = t
    return (ch[0] - t_up) * 1000, (last - t_up) * 1000


def blank_stats(rows, off, g, end_ns):
    t0, t1 = (g["down"] - off) / 1e9, (end_ns - off) / 1e9
    seg = [r for r in rows if t0 <= r["t"] < t1]
    # End of motion: the last frame before 250 ms without a change.
    last = None
    for r in seg:
        if r["changed"] > 150:
            if last is not None and r["t"] - last > 0.25: break
            last = r["t"]
    if last is None: return None
    seg = [r for r in seg if r["t"] <= last]
    dur = last - t0
    if dur <= 0: return None
    tot_blank = 0.0; rowms = 0.0; worst = 0
    for r, nx in zip(seg, seg[1:] + [{"t": last}]):
        dt = (nx["t"] - r["t"]) * 1000
        if r["blank_lines"] >= 2: tot_blank += dt
        rowms += r["blank_lines"] * 2 / ROW_PX * dt; worst = max(worst, r["blank_lines"] * 2 / ROW_PX)
    dist = sum(abs(r["shift"]) for r in seg)
    # Peak speed: the largest shift per frame time over 3 consecutive frames.
    sp = []
    for a, b in zip(seg, seg[3:]):
        dt = b["t"] - a["t"]
        if dt > 0: sp.append(abs(sum(r["shift"] for r in seg[seg.index(a) + 1:seg.index(b) + 1])) / dt)
    return {"blank_share": tot_blank / (dur * 1000), "worst_rows": worst, "blank_rowms_per_s": rowms / dur,
            "motion_ms": dur * 1000, "distance_dp": dist / DP, "peak_dp_per_s": max(sp) / DP if sp else None}


def analyze_recorded(log, tr, video):
    rows = scan_video(video)
    off, err = sync(rows, tr, log)
    out = {"video_frames": len(rows), "sync_matched_share": err, "sync_isolated_share": log.get("_sync_iso")}
    if off is None:
        out["error"] = "could not sync video to trace"; return out
    # Video completeness: app presents in the flings with no video frame within 2 ms.
    vt = np.array([r["t"] * 1e9 + off for r in rows])
    gs = tr["gestures"]; taps, nchips = log["gestures"]["taps"], log["gestures"]["chips"]
    if tr.get("present_source") == "display_frames":  # run 4
        gs = merge_split(gs, [40] * (taps + nchips + 2) + [f["ms"] for f in log["gestures"]["flings"]])
    nf = len(log["gestures"]["flings"])
    expected = 1 + taps + 1 + nchips + nf
    if len(gs) < expected:
        out["error"] = f"saw {len(gs)} gestures, expected {expected}"; return out
    gs = gs[:expected]
    eyes, chips, moves = gs[1:1 + taps], gs[2 + taps:2 + taps + nchips], gs[2 + taps + nchips:]
    for name, evs in (("eye", eyes), ("chip", chips)):
        a, b = zip(*[tap_from_video(rows, off, e["up"]) for e in evs]) if evs else ((), ())
        out[f"{name}_video_first_ms"] = [x for x in a if x is not None]
        out[f"{name}_settled_ms"] = [x for x in b if x is not None]
    # Run 5 on: did each chip tap end on complete content? Blank list lines (sentinel) on the last video frame before
    # the next gesture (DartNative's list draws some rows only after scrolling on a return to "All"; see docs/drafts).
    nxt = [e["down"] for e in chips[1:]] + [moves[0]["down"] if moves else chips[-1]["up"] + 9e8]
    out["chip_end_blank_lines"] = [next((r["blank_lines"] for r in reversed(rows) if r["t"] < (t - off) / 1e9), None)
                                   for t in nxt] if chips else []
    pres = np.array(tr["presents"])
    per = {}
    for i, (g, s) in enumerate(zip(moves, log["gestures"]["flings"])):
        end = moves[i + 1]["down"] if i + 1 < len(moves) else g["down"] + 4e9
        b = blank_stats(rows, off, g, end)
        per.setdefault(s["kind"], []).append(b)
        inw = pres[(pres > g["down"]) & (pres < min(end, g["down"] + 1.5e9))]
        if len(inw) and len(vt):
            idx = np.searchsorted(vt, inw)
            near = [min(abs(vt[min(k, len(vt) - 1)] - p), abs(vt[max(k - 1, 0)] - p)) for k, p in zip(idx, inw)]
            per[s["kind"]][-1] = (per[s["kind"]][-1] or {}) | {"presents_missing_in_video": int(sum(n > 4e6 for n in near)), "presents": len(inw)}
    out["scenarios"] = per
    if tr.get("present_source") == "display_frames" and log.get("launch_cmd_ns"):  # run 4: cold start from video
        out |= welcome_from_video(rows, (log["launch_cmd_ns"] - off) / 1e9, (gs[0]["down"] - off) / 1e9, log["app"])
        out["cold_start_displayed_ms"] = tr["startup_dur_ms"][0] if tr.get("startup_dur_ms") else None
    # Cold-start cross-check: first app frame in the trace vs the first large change in the video (synced).
    lc = (log.get("markers") or {}).get("launch_cmd")
    t_lc = (lc - off) / 1e9 if lc else 0
    first_big = next((r["t"] for r in rows[1:] if r["t"] > t_lc and r["changed"] > 0.12 * W * H), None)
    if first_big is not None and tr["presents"]:
        out["first_frame_video_vs_trace_ms"] = ((first_big * 1e9 + off) - tr["presents"][0]) / 1e6
    return out


def sub_shift(ref, sig, guess, span=12):
    """Content shift of `sig` against `ref` (half-res px, sub-pixel by a parabola through the SAD minimum)."""
    keep = np.r_[0:10, 16:ref.shape[1]]  # leave out the drag column (x 540), where Pointer location draws
    ref, sig = ref[:, keep], sig[:, keep]
    h = ref.shape[0]; costs = {}
    for k in range(int(round(guess)) - span, int(round(guess)) + span + 1):
        if abs(k) > h - 150: continue
        d = np.abs(ref[k:] - sig[:h - k]) if k >= 0 else np.abs(ref[:h + k] - sig[-k:])
        costs[k] = float(d.mean())
    k = min(costs, key=costs.get)
    if k - 1 in costs and k + 1 in costs:
        a, b, c = costs[k - 1], costs[k], costs[k + 1]; den = a - 2 * b + c
        return k + (0.5 * (a - c) / den if den > 0 else 0)
    return float(k)


def analyze_drag(log, tr, video):
    """Drag lag: per frame, (finger travel - content travel) / drag speed. Finger: the centre of Pointer location's
    yellow pointer marker; finger travel is measured from the stroke's known start point. Content travel: the list's
    shift against the frame before the drag (sub-pixel). Steady part only: from 200 ms after the segment appears."""
    rows = scan_video(video, pointer=True)
    drags = log["gestures"]["drags"]
    runs, cur = [], []
    for i, r in enumerate(rows):
        if r.get("yellow"):
            if cur and r["t"] - rows[cur[-1]]["t"] > 0.3: runs.append(cur); cur = []
            cur.append(i)
    if cur: runs.append(cur)
    # Run 5: drop yellow seen in the first 3 s (the launch, before any gesture; drags start after ~10 s): during the
    # window-open animation the home screen's yellow icons can sit in the drag column for over 0.5 s (DartNative,
    # whose launch animation runs longest: 4 of 6 runs in run 5, 5 in run 4). Drag lag values are unchanged by this.
    runs = [x for x in runs if rows[x[-1]]["t"] - rows[x[0]]["t"] > 0.5 and rows[x[0]]["t"] > 3.0]
    out = {"video_frames": len(rows), "drag_segments_found": len(runs)}
    if len(runs) != len(drags):
        out["error"] = f"found {len(runs)} pointer segments for {len(drags)} drags"
        runs = runs[-len(drags):] if len(runs) > len(drags) else runs
    speed = 1000 / 1500  # px per ms (stroke length / duration)
    per = []; allv = []
    for run, s in zip(runs, drags):
        t_first = rows[run[0]]["t"]
        k0 = max(0, next((k for k in range(run[0], -1, -1) if t_first - rows[k]["t"] > 0.12), 0))
        ref = rows[k0]["sig"].astype(np.float32); up = s["to"] < s["from"]
        cum = 0.0; ls = []
        for k in range(k0 + 1, run[-1] + 1):
            r = rows[k]
            if r["changed"] > 50:
                cum = sub_shift(ref, r["sig"].astype(np.float32), cum)
            y = r.get("yellow")
            if not y or r["t"] - t_first < 0.2: continue
            finger = (y[0] + y[1]) / 2  # the marker is centred on the pointer (checked: it starts at the stroke's start and ends at its end)
            d_f = abs(finger - s["from"]); d_c = abs(cum) * 2
            ls.append((d_f - d_c) / speed)
        per.append(float(np.median(ls)) if ls else None); allv += ls
    out["drag_lag_ms"] = per; out["drag_lag_samples"] = len(allv)
    out["drag_lag_p90_ms"] = float(np.percentile(allv, 90)) if allv else None
    return out


def analyze(args):
    out_name, run_json = args
    log = json.load(open(run_json)); d = Path(run_json).parent; rid = log["run"]
    res = {k: log.get(k) for k in ("app", "run", "type", "round", "battery_level", "battery_temp_c", "thermal_status",
                                   "thermal_wait_s", "host_load_1m", "time", "warmup", "error", "attempt", "repeated_because", "alive", "crash",
                                   "pss_fling_mb", "pss_after_mb", "markers")}
    if log.get("error"): return res
    try:
        tr = read_trace(d / f"{rid}.pb", package(log["app"]))
        t = log["type"]
        if t == "timed": res |= analyze_timed(log, tr)
        elif t == "firsttap": res |= analyze_firsttap(log, tr)
        elif t == "recorded": res |= analyze_recorded(log, tr, d / f"{rid}.mp4")
        elif t == "dragrec": res |= analyze_drag(log, tr, d / f"{rid}.mp4")
    except Exception as e:
        import traceback; res["analysis_error"] = traceback.format_exc()[-800:]
    return res


def main():
    a = argparse.ArgumentParser(); a.add_argument("out"); a.add_argument("--only", nargs="*"); a.add_argument("--jobs", type=int, default=6)
    a.add_argument("--suffix", default="")
    a = a.parse_args()
    d = ROOT / "results/v3/android/data" / a.out
    runs = sorted(p for p in d.glob("*.json") if not a.only or p.stem in a.only)
    dst = ROOT / f"results/v3/android/raw/{a.out}-samples{a.suffix}.jsonl"
    with ProcessPoolExecutor(a.jobs) as ex, open(dst, "w") as f:
        for r in ex.map(analyze, [(a.out, str(p)) for p in runs]):
            f.write(json.dumps(r) + "\n"); f.flush()
            print(r["run"], {k: v for k, v in r.items() if isinstance(v, (int, float, str)) and k not in ("run",)}, file=sys.stderr)


if __name__ == "__main__": main()
