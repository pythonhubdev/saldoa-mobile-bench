#!/usr/bin/env python3
"""Run 4: per recorded run, the time from the harness's launch command to Android's startup start (Perfetto
android_startups), i.e. adb starting `monkey`. The report subtracts it so the video cold start counts from Android's
startup start, like the Mi runs. Writes results/v3/android/raw/<out>-launchoffset.json {run: ms}."""
import sys, json
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); import analyze3_android as a
OUT = sys.argv[1] if len(sys.argv) > 1 else "iqooz6pro-v3-run4"
D = a.ROOT / "results/v3/android/data" / OUT

def one(run):
    app = run.split("-")[1]; log = json.load(open(D / f"{run}.json")); tr = a.read_trace(D / f"{run}.pb", a.package(app))
    return run, ((tr["startup"][0] - log["launch_cmd_ns"]) / 1e6 if tr["startup"] and log.get("launch_cmd_ns") else None)

if __name__ == "__main__":
    runs = sorted(p.stem for p in D.glob("*-recorded.json"))
    with ProcessPoolExecutor(5) as ex: res = dict(ex.map(one, runs))
    json.dump(res, open(a.ROOT / f"results/v3/android/raw/{OUT}-launchoffset.json", "w"), indent=0); print(len(res))
