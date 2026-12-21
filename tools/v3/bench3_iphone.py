#!/usr/bin/env python3
"""v3 iPhone benchmark: per round and app, install, then
  1. XCTest metrics (Device2Tests: launch; CPU and memory for eye taps on Home, filter-chip taps and flings on Activity),
  2. a frame pass (Trace2Tests under Instruments' Animation Hitches template: Log in, 16 eye taps, Activity tab,
     16 chip taps, 12 flings; frames and hitches per phase),
then uninstall. The same two passes as v2 (tools/bench2_iphone.py, tools/bench2_iphone_trace.py), now in every round.

    python3 tools/v3/bench3_iphone.py --device UDID --apps-dir DIR --apps flutter,... --rounds 6 --out iphone-v3

DIR holds one signed <app>.app per framework (tools/build/sign.sh). A free developer account keeps only a few app ids,
so several apps share one; each app is installed alone, measured and removed. Only bundle ids starting with
in.saldoa.bench. are ever removed.

Repeat rule (METHODOLOGY-v3 amendment): a pass that fails (non-zero exit, no metrics, or not all five phases) is
repeated at once, up to 2 times; earlier attempts stay in the file with "repeated_because".
POINTS (JSON) overrides tap points for every app; POINTS_<app> for one app.
"""
import argparse, json, os, plistlib, sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import bench2_iphone as m2          # noqa: E402
import bench2_iphone_trace as t2    # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
BASE = dict(m2.POINTS)


def points(app):
    return BASE | json.loads(os.environ.get(f"POINTS_{app}", "{}"))


def metrics_pass(device, bundle, app, iterations, shots):
    m2.POINTS.clear(); m2.POINTS.update(points(app))
    code, rows, errors = m2.measure(device, bundle, iterations, shots)
    ok = code == 0 and rows and all(r["values"] for r in rows)
    return ok, {"exit": code, "errors": errors, "metrics": rows}


def trace_pass(device, bundle, exe, app):
    import re, shutil, subprocess, tempfile
    xctestrun = next((m2.RUNNER / "build/dev/Build/Products").glob("*iphoneos*.xctestrun"))
    work = Path(tempfile.mkdtemp()); trace = work / "t.trace"
    rec = subprocess.Popen(["xcrun", "xctrace", "record", "--device", device, "--template", "Animation Hitches", "--all-processes",
                            "--time-limit", "120s", "--output", str(trace)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    time.sleep(8)
    env = os.environ | {"TEST_RUNNER_BUNDLE_ID": bundle} | {f"TEST_RUNNER_{k}": v for k, v in points(app).items()}
    t = t2.run("xcodebuild", "test-without-building", "-xctestrun", str(xctestrun), "-destination", f"id={device}",
               "-only-testing:SaldoaBenchUITests/Trace2Tests/testJourney", env=env)
    try: rec.wait(timeout=300)
    except subprocess.TimeoutExpired: rec.kill()
    phases = {m.group(1): (float(m.group(2)), float(m.group(3))) for m in re.finditer(r"PHASE (\w+) ([\d.]+) ([\d.]+)", t.stdout)}
    row = {"exit": t.returncode}
    ok = t.returncode == 0 and len(phases) == 5 and trace.exists()
    if ok:
        try: row["phases"] = t2.analyse(trace, exe, phases)
        except Exception as e: ok = False; row["errors"] = [f"analyse: {e}"[:300]]
    else:
        row["errors"] = [l for l in (t.stdout + t.stderr).splitlines() if "error" in l.lower()][:3] or [f"{len(phases)} phases"]
    shutil.rmtree(work, ignore_errors=True)
    return ok, row


def main():
    a = argparse.ArgumentParser(); a.add_argument("--device", required=True); a.add_argument("--apps-dir", required=True)
    a.add_argument("--apps", required=True); a.add_argument("--rounds", type=int, default=6); a.add_argument("--first-round", type=int, default=0)
    a.add_argument("--iterations", type=int, default=5); a.add_argument("--shots", action="store_true")
    a.add_argument("--out", default="iphone-v3")
    a = a.parse_args(); apps = a.apps.split(",")
    raw = ROOT / "results/v3/ios/raw"; raw.mkdir(parents=True, exist_ok=True)
    out = {k: open(raw / f"{a.out}-{k}.jsonl", "a") for k in ("metrics", "frames")}
    for r in range(a.first_round, a.rounds):
        order = apps[r % len(apps):] + apps[:r % len(apps)]
        if r % 2: order.reverse()
        for app in order:
            path = Path(a.apps_dir) / f"{app}.app"
            info = plistlib.loads((path / "Info.plist").read_bytes())
            bundle, exe = info["CFBundleIdentifier"], info["CFBundleExecutable"]
            assert bundle.startswith("in.saldoa.bench.")
            m2.run("xcrun", "devicectl", "device", "uninstall", "app", "--device", a.device, bundle)
            i = m2.run("xcrun", "devicectl", "device", "install", "app", "--device", a.device, str(path))
            if i.returncode:
                for k in out: out[k].write(json.dumps({"app": app, "round": r, "exit": -1, "errors": ["install failed: " + i.stderr[-300:]]}) + "\n"); out[k].flush()
                print(app, r, "install failed", flush=True); continue
            time.sleep(15)  # let the phone settle after an install
            for kind in ("metrics", "frames"):
                for attempt in range(3):
                    shots = ROOT / f"results/v3/ios/shots/{a.out}-{r}-{app}" if (a.shots and kind == "metrics") else None
                    ok, row = metrics_pass(a.device, bundle, app, a.iterations, shots) if kind == "metrics" else trace_pass(a.device, bundle, exe, app)
                    row = {"app": app, "bundle": bundle, "round": r, "attempt": attempt, **row, "time": time.strftime("%Y-%m-%dT%H:%M:%S%z")}
                    if not ok and attempt < 2: row["repeated_because"] = (row.get("errors") or ["failed"])[0][:200]
                    out[kind].write(json.dumps(row) + "\n"); out[kind].flush()
                    summary = ({mm["test"] + ":" + mm["metric"].split(" (")[0]: round(sum(mm["values"]) / len(mm["values"]), 1) for mm in row.get("metrics", []) if mm["values"]}
                               if kind == "metrics" else {k: (v["frames"], v["hitches"], round(v["hitch_ms"], 1)) for k, v in row.get("phases", {}).items()})
                    print(time.strftime("%H:%M"), app, r, kind, "ok" if ok else "FAIL", attempt, summary if ok else row.get("errors"), flush=True)
                    if ok: break
            m2.run("xcrun", "devicectl", "device", "uninstall", "app", "--device", a.device, bundle)


if __name__ == "__main__": main()
