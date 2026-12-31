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

Checks (METHODOLOGY-v3-ios.md, amendment of 22 December, 23:59):
- Before and after each pass, StateTests reads the phone: thermal state (nominal at both ends; before, wait up to 60 min),
  Low Power Mode, battery, and system alerts on screen.
- Every pass keeps named screenshots (welcome, home, activity...). Each is compared with that app's reference
  screenshot (results/v3/ios/data/ref/<app>/<name>.png, checked by eye before the run); a screen that does not match
  (wrong screen, an alert, a banner) fails the pass.
- A pass that fails (non-zero exit, no metrics, not all five phases, a screenshot that does not match, an alert, or a
  thermal state above nominal) is repeated at once, up to 2 times; every attempt stays in the raw file, the earlier
  ones with "repeated_because". Anything still failing after that is retried at the end of the run (make-up pass),
  so no round is left out without trying again.
- --resume skips passes that already have a valid row in the output files, so a restarted run continues.
"""
import argparse, json, os, plistlib, random, re, shutil, signal, subprocess, sys, tempfile, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import bench2_iphone as m2          # noqa: E402
import bench2_iphone_trace as t2    # noqa: E402
sys.path.insert(0, str(Path(__file__).resolve().parent))
import iphone_video as iv           # noqa: E402
# Amendment of 26 Dec: CPU and XCTest's launch metric are dropped (testLaunch is no longer run); memory after
# returning Home is added.
m2.TESTS[:] = ["testHome", "testChips", "testFling", "testHomeAfterActivity"]

ROOT = Path(__file__).resolve().parents[2]
BASE = dict(m2.POINTS)
DATA = ROOT / "results/v3/ios/data"
SHOTS = DATA / "shots"   # git-ignored: screenshots can show notifications
REF = DATA / "ref"
TOL = float(os.environ.get("SHOT_TOL", "14"))
THERMAL_MAX = int(os.environ.get("THERMAL_MAX", "0"))   # 0 = nominal; only the smoke test allows more   # mean abs difference, 0-255, on the checked region
CAPTURE = os.environ.get("CAPTURE", "1") == "1"   # cable screen capture during the frame pass (amendment of 26 Dec)
END_MAX = int(os.environ.get("END_MAX", "1"))   # highest thermal state accepted at the end of a pass (1 = fair)


def log(*a): print(time.strftime("%H:%M:%S"), *a, flush=True)


def points(app):
    return BASE | json.loads(os.environ.get(f"POINTS_{app}", "{}"))


def xctestrun():
    return next((m2.RUNNER / "build/dev/Build/Products").glob("*iphoneos*.xctestrun"))


def state(device):
    """Thermal (0 nominal .. 3 critical), Low Power Mode, battery, charging, alerts on screen."""
    t = m2.run("xcodebuild", "test-without-building", "-xctestrun", str(xctestrun()), "-destination", f"id={device}",
               "-collect-test-diagnostics", "never", "-only-testing:SaldoaBenchUITests/StateTests/testState", timeout=300)
    s = {}
    for m in re.finditer(r"STATE ([^\n]+)", t.stdout):
        for kv in m.group(1).split():
            k, v = kv.split("="); s[k] = int(v)
    return s


def export_shots(result, dest):
    """Exports the named screenshots of a result bundle into dest/<name>.png; returns the names."""
    tmp = Path(tempfile.mkdtemp())
    m2.run("xcrun", "xcresulttool", "export", "attachments", "--path", str(result), "--output-path", str(tmp), timeout=300)
    return name_shots(tmp, dest)


def name_shots(tmp, dest):
    names = []
    try:
        manifest = json.loads((tmp / "manifest.json").read_text())
        dest.mkdir(parents=True, exist_ok=True)
        for t in manifest:
            for a in t.get("attachments", []):
                n = a.get("suggestedHumanReadableName", "")
                f = tmp / a["exportedFileName"]
                if f.suffix.lower() in (".png", ".jpeg", ".jpg", ".heic"):
                    name = re.sub(r"_\d+_[0-9A-F-]+$", "", Path(n).stem)
                    shutil.copy(f, dest / f"{name}.png"); names.append(name)
    except Exception:
        pass
    shutil.rmtree(tmp, ignore_errors=True)
    return names


def region(name):
    # Fractions of the screen height to compare, skipping the status bar (clock, battery). Activity after flings:
    # only the header and the chips (the list has moved). Home and Welcome: the whole screen below the status bar.
    return (0.07, 0.30) if name in ("activity-fling", "activity") else (0.07, 1.0)


def compare(app, name, png):
    """Mean absolute difference (0-255) against the reference, on a 1/10-size grey image; None if no reference."""
    from PIL import Image, ImageChops, ImageStat
    ref = REF / app / f"{'home' if name == 'home-after-activity' else name}.png"
    if not ref.exists(): return None
    a, b = (Image.open(p).convert("L") for p in (ref, png))
    if a.size != b.size: return 255.0
    w, h = a.size; y0, y1 = region(name)
    box = (0, int(h * y0), w, int(h * y1))
    a, b = (i.crop(box).resize((w // 10, (box[3] - box[1]) // 10)) for i in (a, b))
    return round(ImageStat.Stat(ImageChops.difference(a, b)).mean[0], 1)


def check_shots(app, dest, expected):
    """Returns (ok, {name: difference}, problems)."""
    diffs, bad = {}, []
    for n in expected:
        f = dest / f"{n}.png"
        if not f.exists(): bad.append(f"no {n} screenshot"); continue
        d = compare(app, n, f); diffs[n] = d
        if d is not None and d > TOL: bad.append(f"{n} screenshot differs from the reference ({d})")
    return not bad, diffs, bad


def launch_only(device, bundle, app, iterations):
    """testLaunch alone (2 min limit; a normal run takes about 30 s); its xcodebuild output is kept in data/launch-runs/ for every run."""
    out = Path(tempfile.mkdtemp()) / "r.xcresult"; logs = DATA / "launch-runs"; logs.mkdir(parents=True, exist_ok=True)
    env = os.environ | {"TEST_RUNNER_BUNDLE_ID": bundle, "TEST_RUNNER_ITERATIONS": str(iterations)}
    try:
        t = m2.run("xcodebuild", "test-without-building", "-xctestrun", str(xctestrun()), "-destination", f"id={device}",
                   "-resultBundlePath", str(out), "-collect-test-diagnostics", "never", "-only-testing:SaldoaBenchUITests/Device2Tests/testLaunch", env=env, timeout=120)
        code, text = t.returncode, t.stdout + t.stderr
    except subprocess.TimeoutExpired as e:
        code, text = -9, f"TIMEOUT after 120 s\n{(e.stdout or b'').decode(errors='replace') if isinstance(e.stdout, bytes) else (e.stdout or '')}"
    (logs / f"{time.strftime('%H%M%S')}-{app}.log").write_text(text)
    rows = []
    if out.exists():
        metrics = m2.run("xcrun", "xcresulttool", "get", "test-results", "metrics", "--path", str(out)).stdout
        for tt in json.loads(metrics or "[]"):
            for r in tt["testRuns"]:
                for m in r["metrics"]:
                    rows.append({"test": "testLaunch", "metric": m["displayName"], "id": m["identifier"], "unit": m["unitOfMeasurement"], "values": m["measurements"]})
    shutil.rmtree(out.parent, ignore_errors=True)
    # Sometimes the test passes and prints its measurement, then xcodebuild hangs collecting device diagnostics and
    # the result bundle is never written. The values XCTest printed for that run are then used (same measurement).
    m = re.search(r"testLaunch\]' measured \[Duration \(AppLaunch\), s\].*?values: \[([^\]]+)\]", text)
    if not any(r["metric"].startswith("Duration") for r in rows) and m and "testLaunch]' passed" in text:
        rows = [{"test": "testLaunch", "metric": "Duration (AppLaunch)", "id": "com.apple.dt.XCTMetric_ApplicationLaunch-AppLaunch",
                 "unit": "s", "values": [float(x) for x in m.group(1).split(",")], "source": "xcodebuild output"}]
    return (0 if code == 0 else code), rows, ([] if code == 0 else [f"launch-only run exit {code}"])


def metrics_pass(device, bundle, app, iterations, dest):
    m2.POINTS.clear(); m2.POINTS.update(points(app))
    tmp = Path(tempfile.mkdtemp())
    code, rows, errors = m2.measure(device, bundle, iterations, tmp)
    name_shots(tmp, dest)
    empty = 0   # testLaunch is no longer run (amendment of 26 Dec), so no extra launch runs
    ok = code == 0 and bool(rows) and all(r["values"] for r in rows) and {r["test"] for r in rows} >= set(m2.TESTS)
    sok, diffs, bad = check_shots(app, dest, ["welcome", "home", "activity-chips", "activity-fling", "home-after-activity"])
    if not ok and not errors: errors = [f"exit {code}, {len(rows)} metrics"]
    return ok and sok, {"exit": code, "errors": errors + bad, "metrics": rows, "shots": diffs, "launch_empty_runs": empty}


def trace_pass(device, bundle, exe, app, dest):
    work = Path(tempfile.mkdtemp()); trace = work / "t.trace"; result = work / "r.xcresult"
    # Fresh launch from the host, then Instruments attached to the app's process (Hitches, Display). Recording every
    # process instead made the phone stream about 18 GB per pass to the Mac, during and after the journey.
    pl = work / "launch.json"
    # Amendment of 26 Dec: the screen is recorded over the cable for the whole pass (blank rows, launch to Welcome).
    cap = cap_proc = None
    if CAPTURE:
        dev = iv.capture_device()
        if dev:
            dest.mkdir(parents=True, exist_ok=True); cap = dest / "capture.mov"
            cap_proc = subprocess.Popen([str(iv.capture_tool()), dev, str(cap), "400"], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
            t0 = time.time()
            while time.time() - t0 < 15 and not (cap.with_name("capture.mov").exists()): time.sleep(0.2)
            time.sleep(2.0)   # the capture is running and the screen is still (the home screen or the previous app)
    wall_minus_mono = time.time() - time.monotonic()
    launch_host = time.monotonic()
    m2.run("xcrun", "devicectl", "device", "process", "launch", "--terminate-existing", "--device", device, "--json-output", str(pl), bundle, timeout=120)
    pid = json.loads(pl.read_text())["result"]["process"]["processIdentifier"]
    rec = subprocess.Popen(["xcrun", "xctrace", "record", "--device", device, "--instrument", "Hitches", "--instrument", "Display", "--attach", str(pid),
                            "--time-limit", "180s", "--output", str(trace)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    time.sleep(8)
    env = os.environ | {"TEST_RUNNER_BUNDLE_ID": bundle, "TEST_RUNNER_ATTACHED": "1"} | {f"TEST_RUNNER_{k}": v for k, v in points(app).items()}
    t = t2.run("xcodebuild", "test-without-building", "-xctestrun", str(xctestrun()), "-destination", f"id={device}",
               "-resultBundlePath", str(result), "-collect-test-diagnostics", "never", "-only-testing:SaldoaBenchUITests/Trace2Tests/testJourney", env=env, timeout=600)
    time.sleep(3); rec.send_signal(signal.SIGINT)   # stop recording once the journey is over (xctrace then saves)
    t_end = time.time()
    try: rec.wait(timeout=1200)   # then xctrace saves the trace
    except subprocess.TimeoutExpired: rec.kill()
    rec_out = rec.stdout.read() if rec.stdout else ""
    phases = {m.group(1): (float(m.group(2)), float(m.group(3))) for m in re.finditer(r"PHASE (\w+) ([\d.]+) ([\d.]+)", t.stdout)}
    row = {"exit": t.returncode, "trace_save_s": round(time.time() - t_end), "xctrace_exit": rec.returncode}
    ok = t.returncode == 0 and len(phases) == 5 and trace.exists() and rec.returncode == 0
    if rec.returncode != 0: row["errors"] = [f"xctrace exit {rec.returncode}: " + rec_out[-200:]]
    if ok:
        try: row["phases"] = t2.analyse(trace, exe, phases)
        except Exception as e: ok = False; row["errors"] = [f"analyse: {e}"[:300]]
    else:
        row["errors"] = row.get("errors", []) + [l for l in (t.stdout + t.stderr).splitlines() if "error" in l.lower()][:3] or [f"{len(phases)} phases"]
    if cap_proc:
        cap_proc.send_signal(signal.SIGINT)
        try: cap_out, cap_err = cap_proc.communicate(timeout=120)
        except subprocess.TimeoutExpired: cap_proc.kill(); cap_out, cap_err = "", "timeout"
        row["capture_exit"] = cap_proc.returncode
        try:
            row["video"] = iv.analyse(cap, app, launch_host, phases, wall_minus_mono)
            row["video"]["capture_summary"] = (cap_out or "").strip()[-200:]
        except Exception as e: row["video_error"] = f"{type(e).__name__}: {e}"[:300]
    elif CAPTURE: row["video_error"] = "no screen-capture device (is the iPhone on the cable?)"
    # Amendment of 31 Dec: launch to content, blank rows and moving time exist only in the recording, so a pass without them
    # is repeated like any other failed pass.
    if CAPTURE:
        need = [k for k in ("launch_to_welcome_ms", "fling_blank_frame_share", "fling_moving_s") if (row.get("video") or {}).get(k) is None]
        if need: ok = False; row["errors"] = row.get("errors", []) + ["recording: " + (row.get("video_error") or "no " + ", ".join(need))]
    row["launch_host_s"] = launch_host; row["wall_minus_mono_s"] = wall_minus_mono
    if result.exists(): export_shots(result, dest)
    sok, diffs, bad = check_shots(app, dest, ["welcome", "home", "activity"])
    row["shots"] = diffs
    if bad: row["errors"] = row.get("errors", []) + bad
    shutil.rmtree(work, ignore_errors=True)
    return ok and sok, row


def wait_cool(device, settle=0):
    """State before a pass; waits (up to COOL_MIN, default 60 min) while the thermal state is above nominal.
    settle: once nominal, wait this many seconds more and require nominal again (used after a pass ended warm)."""
    s = {}; settled = settle == 0
    for _ in range(int(os.environ.get("COOL_MIN", "60")) + 1):
        try: s = state(device)
        except Exception as e: s = {"error": str(e)[:100]}
        if "thermal" in s and s["thermal"] <= THERMAL_MAX:
            if settled: return s
            log(f"nominal; letting the phone rest {settle} s more before the repeat"); time.sleep(settle); settled = True; continue
        settled = settle == 0
        log("waiting: phone state", s); time.sleep(60)
    return s


def done_set(raw, out):
    """(round, app, kind) that already have a valid row."""
    d = set()
    for k in ("metrics", "frames"):
        f = raw / f"{out}-{k}.jsonl"
        if f.exists():
            for l in f.read_text().splitlines():
                r = json.loads(l)
                if r.get("valid"): d.add((r["round"], r["app"], k))
    return d


def clear_bench_apps(device):
    """A free account allows only 3 of its apps on the phone at once: remove every bench app except the test runner."""
    listing = m2.run("xcrun", "devicectl", "device", "info", "apps", "--device", device, timeout=300).stdout
    for bid in set(re.findall(r"\b(in\.saldoa\.bench\.[\w.]+)", listing)):
        if not bid.startswith("in.saldoa.bench.runner."):
            m2.run("xcrun", "devicectl", "device", "uninstall", "app", "--device", device, bid, timeout=300)


def measure_app(a, app, r, kinds, out, attempts=3, makeup=False):
    path = Path(a.apps_dir) / f"{app}.app"
    info = plistlib.loads((path / "Info.plist").read_bytes())
    bundle, exe = info["CFBundleIdentifier"], info["CFBundleExecutable"]
    assert bundle.startswith("in.saldoa.bench.")
    clear_bench_apps(a.device)
    i = m2.run("xcrun", "devicectl", "device", "install", "app", "--device", a.device, str(path), timeout=600)
    if i.returncode:
        log(app, r, "install failed", i.stderr[-200:]); return False
    time.sleep(15)  # let the phone settle after an install
    all_ok = True
    after = None; row = {}
    for kind in kinds:
        for attempt in range(attempts):
            # The state read just after the previous pass is the state before this one, if it allows a start.
            warm = makeup or (attempt > 0 and any("at the end" in e for e in (row.get("errors") or [])))
            st = (after if (after and "thermal" in after and after["thermal"] <= THERMAL_MAX and not after.get("alerts"))
                  else wait_cool(a.device, settle=300 if warm else 0))
            dest = SHOTS / f"{a.out}-{r}-{app}-{kind}-{'m' if makeup else ''}{attempt}"
            shutil.rmtree(dest, ignore_errors=True)
            try:
                ok, row = metrics_pass(a.device, bundle, app, a.iterations, dest) if kind == "metrics" else trace_pass(a.device, bundle, exe, app, dest)
            except Exception as e:
                ok, row = False, {"exit": -2, "errors": [f"{type(e).__name__}: {e}"[:300]]}
            try: after = state(a.device)
            except Exception as e: after = {"error": str(e)[:100]}
            row["state_after"] = after
            problems = []
            if "thermal" not in st or st["thermal"] > THERMAL_MAX: problems.append(f"thermal state {st.get('thermal')}")
            # Amendment 23 Dec 05:42: a pass may end at "fair" (accepted, marked ended_fair); "serious" or worse is redone.
            if "thermal" not in after or after["thermal"] > END_MAX: problems.append(f"thermal state {after.get('thermal')} at the end")
            elif after["thermal"] > THERMAL_MAX: row["ended_fair"] = True
            if after.get("alerts", 0): problems.append(f"{after['alerts']} system alert(s) on screen after the pass")
            if st.get("alerts", 0): problems.append(f"{st['alerts']} system alert(s) on screen before the pass")
            if st.get("lowpower"): problems.append("Low Power Mode on")
            if problems: ok = False; row["errors"] = row.get("errors", []) + problems
            row = {"app": app, "bundle": bundle, "round": r, "seed": a.seed, "attempt": attempt, "makeup": makeup, "valid": ok, "state": st, **row,
                   "time": time.strftime("%Y-%m-%dT%H:%M:%S%z")}
            if not ok and attempt < attempts - 1: row["repeated_because"] = "; ".join(row.get("errors") or ["failed"])[:300]
            out[kind].write(json.dumps(row) + "\n"); out[kind].flush()
            summary = ({mm["test"] + ":" + mm["metric"].split(" (")[0]: round(sum(mm["values"]) / len(mm["values"]), 1) for mm in row.get("metrics", []) if mm["values"]}
                       if kind == "metrics" else {k: (v["frames"], v["hitches"], round(v["hitch_ms"], 1)) for k, v in row.get("phases", {}).items()})
            log(app, r, kind, "ok" if ok else "FAIL", attempt, row.get("shots"), summary if ok else row.get("errors"))
            if ok: break
        else:
            all_ok = False
    m2.run("xcrun", "devicectl", "device", "uninstall", "app", "--device", a.device, bundle, timeout=300)
    return all_ok


def main():
    a = argparse.ArgumentParser(); a.add_argument("--device", required=True); a.add_argument("--apps-dir", required=True)
    a.add_argument("--apps", required=True); a.add_argument("--rounds", type=int, default=6); a.add_argument("--first-round", type=int, default=0)
    a.add_argument("--iterations", type=int, default=5); a.add_argument("--shots", action="store_true", help="(always on)")
    a.add_argument("--out", default="iphone-v3"); a.add_argument("--resume", action="store_true")
    a.add_argument("--kinds", default="metrics,frames"); a.add_argument("--seed", type=int, required=True)
    a = a.parse_args(); apps = a.apps.split(","); kinds = a.kinds.split(",")
    raw = ROOT / "results/v3/ios/raw"; raw.mkdir(parents=True, exist_ok=True)
    out = {k: open(raw / f"{a.out}-{k}.jsonl", "a") for k in ("metrics", "frames")}
    for r in range(a.first_round, a.rounds):
        # Amendment of 31 Dec: shuffled per round from a recorded seed (as on Android), not rotated. The order depends only
        # on the seed, the round and the set of apps, so --resume continues in the same order.
        order = sorted(apps); random.Random(a.seed * 100 + r).shuffle(order)
        log(f"round {r} (seed {a.seed}):", ",".join(order))
        for app in order:
            todo = [k for k in kinds if not (a.resume and (r, app, k) in done_set(raw, a.out))]
            if todo: measure_app(a, app, r, todo, out)
        log(f"round {r} done")
    # Make-up pass: anything still without a valid row gets up to 3 more attempts, so no round is left out untried.
    for _ in range(2):
        done = done_set(raw, a.out)
        missing = [(r, app, k) for r in range(a.first_round, a.rounds) for app in apps for k in kinds if (r, app, k) not in done]
        if not missing: break
        log("make-up:", missing)
        for r, app, k in missing: measure_app(a, app, r, [k], out, makeup=True)
    done = done_set(raw, a.out)
    missing = [(r, app, k) for r in range(a.first_round, a.rounds) for app in apps for k in kinds if (r, app, k) not in done]
    log("FINISHED; still missing:", missing or "nothing")


if __name__ == "__main__": main()
