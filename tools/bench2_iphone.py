#!/usr/bin/env python3
"""v2 (SPEC2: Welcome, Home, Activity) iPhone benchmark through XCTest's own metrics: Welcome launch, and hitches,
CPU and memory for eye taps on Home, filter-chip taps on Activity and flings on Activity (Device2Tests).

    python3 tools/bench2_iphone.py --device UDID --apps-dir DIR --rounds 3 --out iphone1

DIR holds one signed <app>.app per framework. A free developer account keeps only three apps on a phone, so each app
is installed, measured and removed in turn. Only bundle identifiers starting with in.saldoa.bench are ever removed.
"""
import argparse, json, os, plistlib, shutil, subprocess, tempfile, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RUNNER = ROOT / "tools/ios-runner"
TESTS = ["testLaunch", "testHome", "testChips", "testFling"]
# Points on a 430x932 iPhone 15 Pro Max, checked on screenshots; POINTS (JSON) overrides them.
POINTS = {"LOGIN": "336,840", "EYE": "299,87", "TAB": "130,875", "HOME": "45,875", "CHIP_Y": "198", "CHIP_X": "36,107,196,304"} | json.loads(os.environ.get("POINTS", "{}"))


def run(*cmd, **kw): return subprocess.run(cmd, capture_output=True, text=True, **({"timeout": 900} | kw))


def measure(device, bundle, iterations, shots):
    out = Path(tempfile.mkdtemp()) / "r.xcresult"

    env = os.environ | {"TEST_RUNNER_BUNDLE_ID": bundle, "TEST_RUNNER_ITERATIONS": str(iterations)} | {f"TEST_RUNNER_{k}": v for k, v in POINTS.items()}
    xctestrun = next((RUNNER / "build/dev/Build/Products").glob("*iphoneos*.xctestrun"))
    cmd = ["xcodebuild", "test-without-building", "-xctestrun", str(xctestrun), "-destination", f"id={device}", "-resultBundlePath", str(out), "-collect-test-diagnostics", "never"]
    cmd += [f"-only-testing:SaldoaBenchUITests/Device2Tests/{t}" for t in (os.environ.get("ONLY") or ",".join(TESTS)).split(",")]
    test = run(*cmd, env=env)
    metrics = run("xcrun", "xcresulttool", "get", "test-results", "metrics", "--path", str(out)).stdout
    rows = []
    for t in json.loads(metrics or "[]"):
        name = t["testIdentifier"].split("/")[-1].strip("()")
        for r in t["testRuns"]:
            for m in r["metrics"]:
                rows.append({"test": name, "metric": m["displayName"], "id": m["identifier"], "unit": m["unitOfMeasurement"], "values": m["measurements"]})
    if shots: run("xcrun", "xcresulttool", "export", "attachments", "--path", str(out), "--output-path", str(shots))
    shutil.rmtree(out.parent, ignore_errors=True)
    tail = [l for l in (test.stdout + test.stderr).splitlines() if "error:" in l][:3]
    return test.returncode, rows, tail


def main():
    a = argparse.ArgumentParser(); a.add_argument("--device", required=True); a.add_argument("--apps-dir", required=True)
    a.add_argument("--apps", required=True); a.add_argument("--rounds", type=int, default=3); a.add_argument("--iterations", type=int, default=5)
    a.add_argument("--shots", action="store_true", help="keep screenshots; they can catch notifications")
    a.add_argument("--out", default="iphone2")
    a = a.parse_args(); apps = a.apps.split(",")
    raw = ROOT / "results/ios2/raw"; raw.mkdir(parents=True, exist_ok=True)
    out = open(raw / f"{a.out}.jsonl", "a")
    for r in range(a.rounds):
        order = apps[r % len(apps):] + apps[:r % len(apps)]
        if r % 2: order.reverse()
        for app in order:
            path = Path(a.apps_dir) / f"{app}.app"
            bundle = plistlib.loads((path / "Info.plist").read_bytes())["CFBundleIdentifier"]
            assert bundle.startswith("in.saldoa.bench.")
            i = run("xcrun", "devicectl", "device", "install", "app", "--device", a.device, str(path))
            if i.returncode: print(app, "install failed", i.stderr[-400:], flush=True); continue
            time.sleep(15)  # let the phone settle after an install
            code, rows, errors = measure(a.device, bundle, a.iterations, ROOT / f"results/ios2/shots/{a.out}-{r}-{app}" if a.shots else None)
            row = {"app": app, "bundle": bundle, "round": r, "exit": code, "errors": errors, "metrics": rows, "time": time.strftime("%Y-%m-%dT%H:%M:%S%z")}
            out.write(json.dumps(row) + "\n"); out.flush()
            print(app, r, code, errors, {m["test"] + ":" + m["metric"]: round(sum(m["values"]) / len(m["values"]), 2) for m in rows if m["values"]}, flush=True)
            run("xcrun", "devicectl", "device", "uninstall", "app", "--device", a.device, bundle)


if __name__ == "__main__": main()
