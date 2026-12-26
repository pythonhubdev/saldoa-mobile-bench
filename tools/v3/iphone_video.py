#!/usr/bin/env python3
"""v3 iPhone: measures from the cable screen capture (tools/v3/iphone_screenrec), METHODOLOGY-v3-ios.md amendment of
26 December 2026:

- Moving time of the list in the fling phase (for hitch time per second of motion).
- Blank rows: in the fling phase, the share of captured frames with any blank row (the list's magenta sentinel across
  at least half of a pixel row in the list area), blank lines per frame, and the capture's frame intervals.
- Launch to Welcome: host time of the launch command (and, separately, of the first frame of the launch animation)
  to the first frame where Welcome is drawn (same rule as Android run 4: the screen is Welcome's background apart
  from Welcome's ink, and the ink is at least 10 % of the way to its reference value); and to Welcome complete (98 %
  of the ink in place, staying until Log in).

Times: the recorder writes each frame's Mac host time (mach_absolute_time, seconds), the same clock as Python's
time.monotonic() on macOS. Phase times printed by the UI test are the phone's wall clock; they are mapped to the host
clock through the Mac's wall clock (both phone and Mac keep network time), which the trial checks against the video.

    python3 tools/v3/iphone_video.py <capture.mov> <app> [launch_host_s]
"""
import csv, json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
REF = ROOT / "results/v3/ios/data/ref"
W, H = 430, 932                 # a third of the iPhone 15 Pro Max's 1290 x 2796
STATUS = 160 // 3               # status bar and Dynamic Island, left out
HOME_IND = 90 // 3              # home indicator strip, left out
LIST_X = (int(0.08 * W), int(0.92 * W))


def capture_tool():
    return ROOT / "tools/v3/iphone_screenrec"


def capture_device():
    out = subprocess.run([str(capture_tool()), "list"], capture_output=True, text=True).stdout
    devs = [l.split("\t") for l in out.splitlines() if "\t" in l]
    scr = [d for d in devs if "camera" not in d[0].lower()]
    return scr[0][1] if scr else None


def frames(mov):
    """Yields (host_s, frame HxWx3) for every frame of the capture, at a third of full size."""
    rows = list(csv.DictReader(open(str(mov) + ".frames.csv")))
    cap = np.array([float(r["pts_s"]) for r in rows]); host = np.array([float(r["host_s"]) for r in rows])
    pts = [float(x) for x in subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "frame=pts_time",
           "-of", "csv=p=0", str(mov)], capture_output=True, text=True).stdout.split() if x.strip()]
    if not pts: return
    pr = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(mov), "-fps_mode", "passthrough", "-vf", f"scale={W}:{H}",
                           "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    n = W * H * 3
    for t in pts:
        buf = pr.stdout.read(n)
        if len(buf) < n: break
        c = t - pts[0] + cap[0]
        k = int(np.clip(np.searchsorted(cap, c), 0, len(cap) - 1))
        if k and abs(cap[k - 1] - c) < abs(cap[k] - c): k -= 1
        yield float(host[k]), np.frombuffer(buf, np.uint8).reshape(H, W, 3)
    pr.stdout.close(); pr.wait()


def capture_intervals(mov):
    rows = list(csv.DictReader(open(str(mov) + ".frames.csv")))
    t = np.array([float(r["pts_s"]) for r in rows]); d = np.diff(t) * 1000
    return t, d, sum(int(r["dropped"]) for r in rows)


def welcome_ref(app):
    from PIL import Image
    p = REF / app / "welcome.png"
    if not p.exists(): return None
    return np.asarray(Image.open(p).convert("RGB").resize((W, H), Image.BILINEAR))[::2, ::2].mean(axis=2).astype(np.float32)


def analyse(mov, app, launch_host=None, phases=None, wall_minus_mono=None):
    """phases: {name: (start_epoch, end_epoch)} from the UI test; wall_minus_mono: Mac time.time() - time.monotonic()."""
    ref = welcome_ref(app)
    m = np.ones(ref.shape, bool) if ref is not None else None
    if m is not None: m[:STATUS // 2 + 1] = False; m[-HOME_IND // 2:] = False
    bg = float(np.bincount(ref[m].astype(int).ravel()).argmax()) if ref is not None else None
    ink = (m & (np.abs(ref - bg) > 30)) if ref is not None else None
    to_host = (lambda e: e - wall_minus_mono) if wall_minus_mono is not None else None
    t_login = to_host(phases["login"][0]) if phases and to_host and "login" in phases else None
    fl = (to_host(phases["fling"][0]), to_host(phases["fling"][1]) + 0.5) if phases and to_host and "fling" in phases else None
    wel, flings, first_change, prev, base = [], [], None, None, None
    for t, f in frames(mov):
        if launch_host is not None and t < launch_host:
            base = f; continue
        if launch_host is not None and first_change is None and base is not None:
            if (np.abs(f.astype(np.int16) - base).sum(axis=2) > 36)[STATUS:-HOME_IND].mean() > 0.02: first_change = t
        if ref is not None and launch_host is not None and (t_login is None or t < t_login) and t - launch_host < 12:
            x = f[::2, ::2].mean(axis=2).astype(np.float32)
            wel.append((t, float((np.abs(x - bg)[m] > 30).mean()), float(np.median(np.clip((x[ink] - bg) / (ref[ink] - bg), 0, 1.2))),
                        float((np.abs(x - ref)[ink] <= 30).mean())))
        if fl and fl[0] <= t <= fl[1]:
            L = f[STATUS:H - HOME_IND, LIST_X[0]:LIST_X[1]]
            mag = (L[:, :, 0] > 190) & (L[:, :, 1] < 90) & (L[:, :, 2] > 190)
            moved = prev is not None and (np.abs(f[STATUS:H - HOME_IND:4, ::4].astype(np.int16) - prev).sum(axis=2) > 36).mean() > 0.02
            flings.append((t, int((mag.mean(axis=1) >= 0.5).sum()), moved))
            prev = f[STATUS:H - HOME_IND:4, ::4].astype(np.int16)
    out = {}
    if wel and launch_host is not None:
        settled_nonbg = wel[-1][1]
        first = next((w for w in wel if w[1] <= settled_nonbg + 0.05 and w[2] >= 0.1), None)
        last_bad = max((i for i, w in enumerate(wel) if w[3] < 0.98), default=-1)
        out["welcome_settled_ink_share"] = wel[-1][3]
        if first: out["launch_to_welcome_ms"] = (first[0] - launch_host) * 1000
        if last_bad + 1 < len(wel): out["launch_to_welcome_complete_ms"] = (wel[last_bad + 1][0] - launch_host) * 1000
        if first_change is not None:
            out["launch_to_first_screen_change_ms"] = (first_change - launch_host) * 1000
            if first: out["screen_change_to_welcome_ms"] = (first[0] - first_change) * 1000
    if flings:
        b = np.array([x[1] for x in flings]); ts = np.array([x[0] for x in flings]); iv = np.diff(ts) * 1000
        out["fling_frames"] = len(b); out["fling_blank_frame_share"] = float((b > 0).mean())
        out["fling_blank_lines_max"] = int(b.max()); out["fling_blank_lines_mean"] = float(b.mean())
        out["fling_capture_interval_ms"] = {"median": float(np.median(iv)), "p95": float(np.percentile(iv, 95)), "max": float(iv.max())} if len(iv) else None
        mv = np.array([x[2] for x in flings])
        out["fling_moving_s"] = float(np.minimum(iv, 50)[mv[1:]].sum() / 1000) if len(iv) else None  # for hitch time per second of motion
        ivm = iv[mv[1:] & mv[:-1]] if len(iv) else iv   # gaps only while the list is moving
        out["fling_capture_interval_moving_ms"] = {"median": float(np.median(ivm)), "p95": float(np.percentile(ivm, 95)), "max": float(ivm.max())} if len(ivm) else None
        out["fling_capture_gaps"] = int((ivm > 2 * np.median(ivm)).sum()) if len(ivm) else None
    t, d, dropped = capture_intervals(mov)
    out["capture"] = {"frames": len(t), "interval_median_ms": float(np.median(d)) if len(d) else None,
                      "interval_p95_ms": float(np.percentile(d, 95)) if len(d) else None, "dropped": dropped}
    return out


if __name__ == "__main__":
    print(json.dumps(analyse(sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else None), indent=1))
