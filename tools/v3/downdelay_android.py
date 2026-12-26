#!/usr/bin/env python3
"""Touch-down delay (an observation, not pre-registered): for every gesture of the timed runs, the time from the
touch's event time to the app's main thread starting `deliverInputEvent` for that DOWN. Written to
results/v3/android/raw/<out>-downdelay.json as {app: {"taps": [...], "flings": [[per fling]...], "drags": [...]}}.

    .toolchains/venv/bin/python tools/v3/downdelay_android.py iqooz6pro-v3-run4
"""
import sys, json
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); import analyze3_android as a

OUT = sys.argv[1] if len(sys.argv) > 1 else "iqooz6pro-v3-run4"
D = a.ROOT / "results/v3/android/data" / OUT


def one(run):
    app = run.split("-")[1]; log = json.load(open(D / f"{run}.json"))
    if log.get("error") or log.get("warmup") or log.get("repeated_because"): return None
    tr = a.read_trace(D / f"{run}.pb", a.package(app)); g = log["gestures"]; taps = g["taps"]
    gs = tr["gestures"]
    if tr.get("present_source") == "display_frames":
        gs = a.merge_split(gs, [40] * (2 * taps + 2) + [x["ms"] for x in g["flings"]] + [x["ms"] for x in g["drags"]])
    n = 2 + 2 * taps + len(g["flings"]) + len(g["drags"])
    if len(gs) < n: return None
    dl = [(x["down_rx"] - x["down"]) / 1e6 for x in gs[:n]]
    nf = len(g["flings"])
    return app, run, {"taps": dl[:2 + 2 * taps], "flings": dl[2 + 2 * taps:2 + 2 * taps + nf], "drags": dl[2 + 2 * taps + nf:]}


if __name__ == "__main__":
    runs = sorted(p.stem for p in D.glob("*-timed.json"))
    res = {}
    with ProcessPoolExecutor(5) as ex:
        for r in ex.map(one, runs):
            if r: res.setdefault(r[0], {})[r[1]] = r[2]
    dst = a.ROOT / f"results/v3/android/raw/{OUT}-downdelay.json"
    json.dump(res, open(dst, "w"), indent=0); print("wrote", dst)
