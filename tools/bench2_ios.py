#!/usr/bin/env python3
"""iOS Simulator benchmark for the v2 apps (SPEC2: Welcome, Home, Activity).

Per app and round:
- launches: cold launch to the Welcome screen's marker (process start to "SALDOABENCH welcome_ready" in the unified
  log), and memory (phys_footprint) on Welcome five seconds later;
- one session: the Journey2Tests XCUITest (Log in, 8 eye taps, Activity tab, 8 chip taps, 12 flings) while the host
  samples the app's CPU time; Welcome to Home and Home to Activity are the tap phase's start to the screen's marker;
  memory after the Activity flings.

No frame metrics: the Simulator composites on the Mac's GPU, so its frame timing says nothing about a phone.
Flutter can only build debug (JIT) for the Simulator, so its row is not comparable; the report marks it.
"""
import argparse, json, os, re, subprocess, threading, time
from datetime import datetime
from pathlib import Path
import psutil

ROOT = Path(__file__).resolve().parent.parent
UDID = os.environ.get("SIM", "AB356061-962C-41AE-9FCE-DBB4287F9C66")  # iPhone 17, iOS 27.3
APPS = ["flutter", "reactnative", "loom", "nitroui", "one", "nsh", "nshrust", "whisker", "exact"]
BUNDLES = {}
# One writes console output to stdout, not the unified log, in a release build: its markers are read from the
# launch's console (`simctl launch --console-pty`), timed when the host receives each line.
STDOUT_MARKERS = {"one"}
DEBUG_ONLY = {"flutter", "dartnative"}  # neither can build release for the Simulator


def run(*cmd, **kw): return subprocess.run(cmd, capture_output=True, text=True, **kw).stdout
def bundle(app): return BUNDLES.get(app, f"in.saldoa.bench.{app}")


def cpu_ms(p):
    t = psutil.Process(p).cpu_times()
    return (t.user + t.system) * 1000


def footprint_mb(p):
    m = re.search(r"phys_footprint: ([\d.]+) (KB|MB|GB)", run("footprint", str(p)))
    return float(m.group(1)) * {"KB": 1 / 1024, "MB": 1, "GB": 1024}[m.group(2)] if m else None


class Markers:
    """Streams the unified log for SALDOABENCH markers; times are Unix seconds."""
    def __init__(self):
        self.proc = subprocess.Popen(["xcrun", "simctl", "spawn", UDID, "log", "stream", "--level", "debug", "--style", "ndjson",
                                      "--predicate", 'eventMessage CONTAINS "SALDOABENCH"'], stdout=subprocess.PIPE, text=True)
        time.sleep(1.5)

    def stop(self):
        self.proc.terminate()
        out = {}
        for line in self.proc.stdout:
            if not line.startswith("{"): continue
            ev = json.loads(line)
            m = re.search(r"SALDOABENCH (\w+)", ev.get("eventMessage", ""))
            if m and m.group(1) not in out:
                out[m.group(1)] = datetime.strptime(ev["timestamp"], "%Y-%m-%d %H:%M:%S.%f%z").timestamp()
        return out


class Console:
    """The app's stdout through `simctl launch --console-pty`; marker times are when each line arrives."""
    def __init__(self, app):
        self.proc = subprocess.Popen(["xcrun", "simctl", "launch", "--console-pty", UDID, bundle(app)],
                                     stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors="replace")
        self.pid, self.lines = None, []
        threading.Thread(target=self.read, daemon=True).start()
        for _ in range(200):  # --console-pty prints no pid: read it from launchd
            m = re.search(rf"^(\d+)\s.*UIKitApplication:{re.escape(bundle(app))}\[", run("xcrun", "simctl", "spawn", UDID, "launchctl", "list"), re.M)
            if m: self.pid = int(m.group(1)); break
            time.sleep(0.05)

    def read(self):
        for line in self.proc.stdout:
            now = time.time()
            self.lines.append((now, line))

    def marks(self, since=0.0):
        out = {}
        for t, line in list(self.lines):
            m = re.search(r"SALDOABENCH (\w+)", line)
            if m and t >= since and m.group(1) not in out: out[m.group(1)] = t
        return out


console = None


def launch(app):
    global console
    run("xcrun", "simctl", "terminate", UDID, bundle(app)); time.sleep(2)
    if console: console.proc.terminate(); console = None
    marks = Markers()
    if app in STDOUT_MARKERS:
        console = Console(app); p = console.pid
    else:
        out = run("xcrun", "simctl", "launch", UDID, bundle(app))
        p = int(out.rsplit(":", 1)[1])
    born = psutil.Process(p).create_time()
    time.sleep(5)
    cpu, mem = cpu_ms(p), footprint_mb(p)
    m = marks.stop() if not console else (marks.stop(), console.marks())[1]
    ready = (m["welcome_ready"] - born) * 1000 if "welcome_ready" in m else None
    return p, {"launch_ms": ready, "launch_cpu_ms": cpu, "welcome_footprint_mb": mem}


def session(app, p, a):
    phases = ROOT / "results/ios2/phases.txt"; phases.write_text("")
    env = os.environ | {"TEST_RUNNER_BUNDLE_ID": bundle(app), "TEST_RUNNER_PHASES": str(phases), "TEST_RUNNER_LOGIN": a.login,
                        "TEST_RUNNER_EYE": a.eye, "TEST_RUNNER_TAB": a.tab, "TEST_RUNNER_CHIP_Y": a.chip_y, "TEST_RUNNER_CHIP_X": a.chip_x}
    marks = Markers()
    test = subprocess.Popen(["xcodebuild", "test-without-building", "-project", str(ROOT / "tools/ios-runner/SaldoaBench.xcodeproj"),
                             "-scheme", "SaldoaBench", "-destination", f"id={UDID}", "-derivedDataPath", str(ROOT / "tools/ios-runner/build"),
                             "-only-testing:SaldoaBenchUITests/Journey2Tests/testJourney"],
                            env=env, stdout=open(ROOT / "results/ios2/xctest.log", "w"), stderr=subprocess.STDOUT)
    samples = []
    while test.poll() is None:
        try: samples.append((time.time(), cpu_ms(p)))
        except psutil.NoSuchProcess: pass  # crashed; the phases it finished still count
        time.sleep(0.02)
    m = marks.stop() if not console else (marks.stop(), console.marks(since=time.time() - 3600))[1]
    def at(t): return min(samples, key=lambda s: abs(s[0] - t))[1]
    out, starts = {}, {}
    for line in phases.read_text().splitlines():
        name, t0, t1 = line.split(); t0, t1 = float(t0), float(t1)
        starts[name] = t0
        out[f"{name}_cpu_ms"] = at(t1) - at(t0); out[f"{name}_secs"] = t1 - t0
    if "home_ready" in m and "login" in starts: out["login_to_home_ms"] = (m["home_ready"] - starts["login"]) * 1000
    if "activity_ready" in m and "tab" in starts: out["tab_to_activity_ms"] = (m["activity_ready"] - starts["tab"]) * 1000
    out["alive"] = test.returncode == 0 and psutil.pid_exists(p)
    if out["alive"]: out["scrolled_footprint_mb"] = footprint_mb(p)
    return out


def main():
    a = argparse.ArgumentParser(); a.add_argument("--apps", default=",".join(APPS)); a.add_argument("--rounds", type=int, default=5)
    a.add_argument("--launches", type=int, default=4); a.add_argument("--out", default="sim")
    # Points on an iPhone 17 (402 x 874), read from screenshots of the apps; the same for every app by design.
    a.add_argument("--login", default="310,782"); a.add_argument("--eye", default="270,90"); a.add_argument("--tab", default="122,815")
    a.add_argument("--chip-y", default="202"); a.add_argument("--chip-x", default="36,107,196,304")
    a = a.parse_args(); apps = a.apps.split(",")
    raw = ROOT / "results/ios2/raw"; raw.mkdir(parents=True, exist_ok=True)
    out = open(raw / f"{a.out}.jsonl", "a")
    def put(**row):
        row |= {"time": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "host_load_1m": round(os.getloadavg()[0], 2),
                "build": "debug" if row.get("app") in DEBUG_ONLY else "release"}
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
