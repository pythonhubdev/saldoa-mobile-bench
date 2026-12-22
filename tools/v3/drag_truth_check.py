"""Drag lag against the gesture helper's scripted finger path (not Pointer location). Usage: drag_truth_check.py <run> ..."""
import sys, json, numpy as np
sys.path.insert(0, "tools/v3"); import analyze3_android as A
D = "results/v3/android/data/mi11xpro-v3-run3-drag/"
def run(name):
    log = json.load(open(D + name + ".json")); app = log["app"]
    tr = A.read_trace(D + name + ".pb", A.package(app))
    rows = A.scan_video(D + name + ".mp4", pointer=True)
    off, share = A.sync(rows, tr, log)
    vt = np.array([r["t"] for r in rows]) * 1e9 + off
    drags = [g for g in tr["gestures"] if g["up"] - g["down"] > 1.2e9][-6:]
    out = []
    for g, s in zip(drags, log["gestures"]["drags"]):
        L = abs(s["to"] - s["from"]); dur = (g["up"] - g["down"]) / 1e6; sp = L / dur
        k0 = int(np.searchsorted(vt, g["down"])) - 1
        ref = rows[k0]["sig"].astype(np.float32); cum = 0.0; lag_c, lag_m, post = [], [], []
        for k in range(k0 + 1, len(rows)):
            t = (vt[k] - g["down"]) / 1e6
            if t > dur + 300: break
            if rows[k]["changed"] > 50: cum = A.sub_shift(ref, rows[k]["sig"].astype(np.float32), cum)
            c = abs(cum) * 2; f = L * min(max(t / dur, 0), 1)
            y = rows[k].get("yellow")
            if 200 < t < dur:
                lag_c.append((f - c) / sp)
                if y: lag_m.append((f - abs((y[0] + y[1]) / 2 - s["from"])) / sp)
            if t >= dur: post.append((round(t - dur), round(c - L)))
        out.append({"content_vs_true_ms": round(float(np.median(lag_c)), 1), "marker_vs_true_ms": round(float(np.median(lag_m)), 1) if lag_m else None,
                    "after_lift_content_minus_end_px": post[:: max(1, len(post) // 8)], "max_overshoot_px": max(p[1] for p in post) if post else None})
    return {"run": name, "sync_share": round(share, 2), "drags": out}
for n in sys.argv[1:]: print(json.dumps(run(n)))
