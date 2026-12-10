#!/usr/bin/env python3
"""iOS Simulator benchmark: launch, memory, CPU. Same shape of output as bench_android.py.

Frame smoothness is not measured here: the Simulator composites on the Mac's GPU and reports no usable hitch data.
Flutter (and DartNative) can only run debug builds in the Simulator, so their iOS rows are not comparable.
"""
import argparse, json, os, re, subprocess, time
from pathlib import Path
import psutil

ROOT = Path(__file__).resolve().parent.parent
UDID = os.environ.get("SIM", "256B9DF6-DEF4-45FD-94C8-996800D1F84D")
APPS = ["flutter", "dartnative", "nsh", "nshrust", "exact", "reactnative", "loom", "whisker", "nitroui", "one"]


def run(*cmd, **kw): return subprocess.run(cmd, capture_output=True, text=True, **kw).stdout


def bundle(app): return f"in.saldoa.bench.{app}"


def pid(app):
    m = re.search(rf"^(\d+)\s.*UIKitApplication:{bundle(app)}\[", run("xcrun", "simctl", "spawn", UDID, "launchctl", "list"), re.M)
    return int(m.group(1)) if m else None


def cpu_ms(p):
    t = psutil.Process(p).cpu_times()
    return (t.user + t.system) * 1000


def footprint_mb(p):
    m = re.search(r"phys_footprint: ([\d.]+) (KB|MB|GB)", run("footprint", str(p)))
    return float(m.group(1)) * {"KB": 1 / 1024, "MB": 1, "GB": 1024}[m.group(2)]


def launch(app):
    run("xcrun", "simctl", "terminate", UDID, bundle(app)); time.sleep(2)
    log = subprocess.Popen(["xcrun", "simctl", "spawn", UDID, "log", "stream", "--level", "debug", "--style", "ndjson",
                            "--predicate", 'eventMessage CONTAINS "SALDOABENCH home_ready"'], stdout=subprocess.PIPE, text=True)
    time.sleep(1.5)
    out = run("xcrun", "simctl", "launch", UDID, bundle(app))
    p = int(out.rsplit(":", 1)[1])
    born = psutil.Process(p).create_time()
    time.sleep(5)
    cpu, mem = cpu_ms(p), footprint_mb(p)
    priority = int(run("ps", "-o", "pri=", "-p", str(p)))
    log.terminate()
    ready = None
    for line in log.stdout:
        if '"SALDOABENCH' in line or "SALDOABENCH home_ready" in line:
            if not line.startswith("{"): continue
            ts = json.loads(line)["timestamp"]
            from datetime import datetime
            ready = (datetime.strptime(ts, "%Y-%m-%d %H:%M:%S.%f%z").timestamp() - born) * 1000
            break
    return p, {"ready_ms": ready, "launch_cpu_ms": cpu, "home_footprint_mb": mem, "priority": priority}


def session(app, p, a):
    phases = ROOT / "results/ios/phases.txt"; phases.write_text("")
    env = os.environ | {"TEST_RUNNER_BUNDLE_ID": bundle(app), "TEST_RUNNER_PHASES": str(phases),
                        "TEST_RUNNER_RANGE_Y": str(a.range_y), "TEST_RUNNER_FILTER_Y": str(a.filter_y)}
    test = subprocess.Popen(["xcodebuild", "test-without-building", "-project", str(ROOT / "tools/ios-runner/SaldoaBench.xcodeproj"),
                             "-scheme", "SaldoaBench", "-destination", f"id={UDID}", "-derivedDataPath", str(ROOT / "tools/ios-runner/build")],
                            env=env, stdout=open(ROOT / "results/ios/xctest.log", "w"), stderr=subprocess.STDOUT)
    samples = []
    while test.poll() is None:
        try: samples.append((time.time(), cpu_ms(p)))
        except psutil.NoSuchProcess: pass  # crashed; the phases it finished still count
        time.sleep(0.02)
    def at(t): return min(samples, key=lambda s: abs(s[0] - t))[1]
    out = {}
    for line in phases.read_text().splitlines():
        name, t0, t1 = line.split(); t0, t1 = float(t0), float(t1)
        out[f"{name}_cpu_ms"] = at(t1) - at(t0); out[f"{name}_secs"] = t1 - t0
    out["alive"] = test.returncode == 0 and pid(app) == p
    if out["alive"]: out["scrolled_footprint_mb"] = footprint_mb(p)
    return out


def main():
    a = argparse.ArgumentParser(); a.add_argument("--apps", default=",".join(APPS)); a.add_argument("--rounds", type=int, default=5)
    a.add_argument("--launches", type=int, default=4); a.add_argument("--out", default="main")
    a.add_argument("--range-y", default="280"); a.add_argument("--filter-y", default="163")
    a = a.parse_args(); apps = a.apps.split(",")
    raw = ROOT / "results/ios/raw"; raw.mkdir(parents=True, exist_ok=True)
    out = open(raw / f"{a.out}.jsonl", "a")
    def put(**row):
        row |= {"time": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "host_load_1m": round(os.getloadavg()[0], 2)}
        out.write(json.dumps(row) + "\n"); out.flush()
        print({k: (round(v, 1) if isinstance(v, float) else v) for k, v in row.items()}, flush=True)
    for app in apps: launch(app)  # thrown away
    for r in range(a.rounds):
        order = apps[r % len(apps):] + apps[:r % len(apps)]
        if r % 2: order.reverse()
        for app in order:
            waited = 0
            while os.getloadavg()[0] > 12 and waited < 300: time.sleep(10); waited += 10
            try:
                for n in range(a.launches):
                    p, row = launch(app); put(kind="launch", app=app, round=r, n=n, **row)
                put(kind="session", app=app, round=r, **session(app, p, a))
            except Exception as e:
                put(kind="error", app=app, round=r, error=repr(e))
            run("xcrun", "simctl", "terminate", UDID, bundle(app))


if __name__ == "__main__": main()
