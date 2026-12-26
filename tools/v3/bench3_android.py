#!/usr/bin/env python3
"""Benchmark v3, Android: collects traces and recordings (METHODOLOGY-v3.md). Analysis is offline (analyze3_android.py),
so the Mac does nothing but drive the phone while it measures.

    .toolchains/venv/bin/python tools/v3/bench3_android.py --rounds 6 --out mi11xpro-v3
    .toolchains/venv/bin/python tools/v3/bench3_android.py --phase drag --rounds 6 --out mi11xpro-v3   # pointer location on

Per app and round (phase "main"): a timed run (Perfetto, no video), a first-working-tap run (Perfetto), and a recorded
run (Perfetto + screenrecord). Phase "drag": recorded slow drags with Developer options > Pointer location on.
Every run's schedule (what was sent, when) goes to data/<out>/<run>.json next to its trace and video; one line per run
goes to raw/<out>-runs.jsonl.
"""
import argparse, json, os, random, re, subprocess, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SERIAL = os.environ.get("SERIAL", "a1a0b6a7")
ADB = [os.path.expanduser("~/Library/Android/sdk/platform-tools/adb"), "-s", SERIAL]
LOCK = "/tmp/saldoa-devlock"
INPUT = os.environ.get("INPUT", "helper")  # "touch" from the iQOO run (METHODOLOGY-v3, amendment of 26 Dec 2026)
TOUCHPLAY = "/data/local/tmp/touchplay"  # built from tools/touchplay (see its README)
SCREEN_H = int(os.environ.get("SCREEN_H", 2400))  # iQOO: 2404
APPS = ["flutter", "dartnative", "reactnative", "loom", "lynx", "nsh", "nshrust", "nitroui", "one", "whisker", "rune"]
PACKAGES = {"whisker": "com.saldoa.bench.whisker"}
def package(app): return PACKAGES.get(app, f"in.saldoa.bench.{app}")

# Mi 11X Pro, 1080 x 2400, density override 352 (2.2 px/dp). Checked on every app's screenshots (see README).
PTS = json.loads(os.environ.get("POINTS", "{}"))
LOG_IN = tuple(PTS.get("LOG_IN", (850, 2268)))
EYE = tuple(PTS.get("EYE", (792, 142)))
TAB_ACTIVITY = tuple(PTS.get("TAB_ACTIVITY", (324, 2330)))
CHIPS = [tuple(c) for c in PTS.get("CHIPS", [(236, 388), (431, 388), (668, 388), (80, 388)])]  # out, in, review, All
INERT = tuple(PTS.get("INERT", (540, 1300)))  # keep-awake tap, only on the black keep-awake screen
MID_X = 540
DP = 2.2
# Fling strokes: (name, from_y, to_y, ms). Speed = length / duration, in dp/s (framework-independent; calibrated once).
FLINGS = [("f3k", 2000, 1000, 152), ("f8k", 2000, 1000, 57), ("f15k", 2050, 950, 33)]
BURST = ("burst8k", 2000, 1000, 57, 250, 5)  # 5 strokes of f8k, 250 ms apart
DRAG = (1950, 950, 1500)  # slow drag: 1000 px over 1.5 s = 303 dp/s


def sh(cmd, timeout=300, **kw):
    return subprocess.run(ADB + ["shell", cmd], capture_output=True, text=True, timeout=timeout, **kw).stdout


def mono_ns():
    """Marks the launch command in the log; its CLOCK_MONOTONIC time (the traces' clock) is read back from logcat
    as the marker `launch_cmd` (/proc/uptime is boot time, which counts suspend)."""
    sh("log -t SALDOABENCH 'SALDOABENCH launch_cmd'")
    return None


class Gesture:
    """Taps and swipes.
    INPUT=touch (iQOO run 4 on): tools/touchplay, a virtual touchscreen (Linux uinput) driven from adb shell. Android
    reads it like any touchscreen; taps are held 40 ms, swipes report a position every 4 ms; all timing is on the phone.
    One touchplay process serves the whole session (one script per line, answered "done <id>").
    INPUT=helper: the bench's gesture helper (tools/gesture), used for the Mi runs."""
    proc = None

    def _touch(self):
        if self.proc is None or self.proc.poll() is not None:
            import queue, threading
            self.proc = subprocess.Popen(ADB + ["shell", f"{TOUCHPLAY} 1080 {SCREEN_H}"], stdin=subprocess.PIPE,
                                         stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1)
            self.q = queue.Queue(); self.seen = set()
            threading.Thread(target=lambda: [self.q.put(l.strip()) for l in self.proc.stdout], daemon=True).start()
            if self.q.get(timeout=20) != "ready": raise RuntimeError("touchplay did not start")
        return self.proc

    def start(self, steps):
        self.id = str(time.monotonic_ns())
        self.budget = sum(s[1] / 1000 if s[0] == "sleep" else (s[5] if s[0] == "swipe" else 40) / 1000 + 0.15 for s in steps) + 30
        self.t0 = time.time()
        if INPUT == "touch":
            p = self._touch(); p.stdin.write(self.id + ";" + ";".join(" ".join(map(str, s)) for s in steps) + "\n"); p.stdin.flush()
            return
        script = ";".join(" ".join(map(str, s)) for s in steps)
        sh(f"am broadcast -a in.saldoa.bench.gesture.RUN -p in.saldoa.bench.gesture --es id {self.id} --es script '{script}'")

    def done(self):
        if INPUT == "touch":
            while not self.q.empty(): self.seen.add(self.q.get())
            return f"done {self.id}" in self.seen
        out = subprocess.run(ADB + ["logcat", "-d", "-s", "SaldoaGesture:I"], capture_output=True, text=True).stdout
        return f"GESTURE_DONE {self.id}" in out

    def wait(self):
        while time.time() - self.t0 < self.budget:
            time.sleep(0.05 if INPUT == "touch" else 0.25)
            if self.done(): return
        if INPUT == "touch" and self.proc: self.proc.kill(); self.proc = None
        raise RuntimeError("gesture script timed out")

    def run(self, steps): self.start(steps); self.wait()


G = Gesture()


def keepawake(black=False):
    """Mi runs: a black keep-awake activity (adb could not keep that screen on). INPUT=touch (iQOO): the phone's own
    "stay awake while charging" keeps the screen on, and runs start from the home screen."""
    # FRONT=keepawake (iQOO first-working-tap re-measure, 26 Dec): touches sent before the launch must land on the
    # black activity, not on the home screen (where Log in's position is the camera icon). From run 5 the
    # first-working-tap runs always do this (black=True); every other run starts from the home screen, as in run 4.
    front_home = INPUT == "touch" and not black and os.environ.get("FRONT") != "keepawake"
    sh("input keyevent KEYCODE_HOME" if front_home else "am start -n in.saldoa.bench.keepawake/.Main")


def perfetto_start(pkg, path):
    cfg = f"""buffers {{ size_kb: 262144 fill_policy: RING_BUFFER }}
data_sources {{ config {{ name: "android.surfaceflinger.frame" }} }}
data_sources {{ config {{ name: "android.surfaceflinger.frametimeline" }} }}
data_sources {{ config {{ name: "linux.process_stats" process_stats_config {{ scan_all_processes_on_start: true }} }} }}
data_sources {{ config {{ name: "linux.ftrace" ftrace_config {{
  ftrace_events: "sched/sched_process_exit" ftrace_events: "sched/sched_process_free"
  ftrace_events: "task/task_newtask" ftrace_events: "task/task_rename"
  atrace_apps: "{pkg}" atrace_apps: "system_server"
  atrace_categories: "input" atrace_categories: "view" atrace_categories: "am" atrace_categories: "wm"
  atrace_categories: "dalvik" atrace_categories: "aidl" }} }} }}
duration_ms: 300000
"""
    sh(f"rm -f {path}; perfetto -c - --txt -o {path} --background-wait", input=cfg)


def perfetto_stop():
    sh("kill -TERM $(pidof perfetto) 2>/dev/null; while pidof perfetto >/dev/null; do sleep 0.1; done")


def gestures_missing(log, d):
    """Repeat rule (METHODOLOGY-v3, amendment of 21 Dec 2026): the analyser's gesture count for a timed or recorded
    run, checked straight after the run. Returns a reason string if gestures are missing, else None."""
    if log.get("type") not in ("timed", "recorded") or log.get("error"): return None
    import sys; sys.path.insert(0, str(Path(__file__).parent)); import analyze3_android as an
    g = log["gestures"]; taps = g["taps"]; nf = len(g["flings"])
    expected = 1 + taps + 1 + (taps + nf + len(g.get("drags", [])) if log["type"] == "timed" else g["chips"] + nf)
    seen = len(an.read_trace(d / f"{log['run']}.pb", package(log["app"]))["gestures"])
    return None if seen >= expected else f"saw {seen} gestures, expected {expected}"


def thermal_ok(log):
    waited = 0
    while True:
        st = re.search(r"Thermal Status: (\d+)", sh("dumpsys thermalservice"))
        st = int(st.group(1)) if st else -1
        if st <= 0 or waited >= 900:
            log["thermal_status"] = st; log["thermal_wait_s"] = waited; return
        keepawake(); time.sleep(30); waited += 30
        if INPUT != "touch": G.run([("tap", *INERT)])


def battery():
    b = sh("dumpsys battery")
    g = lambda k: (m := re.search(rf"{k}: (\d+)", b)) and int(m.group(1))
    return {"battery_level": g("level"), "battery_temp_c": (g("temperature") or 0) / 10}


def pss_mb(pkg):
    m = re.search(r"TOTAL PSS:\s+(\d+)", sh(f"dumpsys meminfo -s {pkg}"))
    return int(m.group(1)) / 1024 if m else None


def launch(pkg):
    """Cold start from the keep-awake screen; returns the phone's monotonic time just before the start command."""
    sh(f"am force-stop {pkg}"); keepawake(); time.sleep(1.5)
    subprocess.run(ADB + ["logcat", "-c"], capture_output=True)
    t = mono_ns()
    sh(f"monkey -p {pkg} -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1")
    return t


def logcat():
    return subprocess.run(ADB + ["logcat", "-d", "-v", "monotonic"], capture_output=True, text=True, errors="replace").stdout


def markers(log):
    out = {}
    for line in log.splitlines():
        m = re.search(r"SALDOABENCH (\w+)", line)
        if m and m.group(1) not in out:
            try: out[m.group(1)] = int(float(line.split()[0]) * 1e9)
            except ValueError: pass
    return out


def flings_steps(rest=2500):
    """4 flings at each speed, alternating up the list and back, then a burst of 5, all from the top of the list."""
    steps, sched = [], []
    for name, a, b, ms in FLINGS:
        for k in range(4):
            f, t = (a, b) if k % 2 == 0 else (b, a)
            steps += [("swipe", MID_X, f, MID_X, t, ms), ("sleep", rest)]
            sched.append({"kind": name, "from": f, "to": t, "ms": ms, "dp_per_s": abs(t - f) / DP / ms * 1000})
    name, a, b, ms, gap, n = BURST
    for k in range(n):
        steps += [("swipe", MID_X, a, MID_X, b, ms), ("sleep", gap)]
        sched.append({"kind": name, "from": a, "to": b, "ms": ms, "dp_per_s": abs(b - a) / DP / ms * 1000})
    steps += [("sleep", rest)]
    return steps, sched


def drag_steps(n=4):
    a, b, ms = DRAG
    steps, sched = [], []
    for k in range(n):
        f, t = (a, b) if k % 2 == 0 else (b, a)
        steps += [("swipe", MID_X, f, MID_X, t, ms), ("sleep", 1200)]
        sched.append({"kind": "drag", "from": f, "to": t, "ms": ms, "dp_per_s": abs(t - f) / DP / ms * 1000})
    return steps, sched


def run_timed(app, d, rid, taps=20, warmup=False):
    pkg = package(app); trace = "/data/misc/perfetto-traces/v3.pb"; log = {"app": app, "run": rid, "type": "timed"}
    perfetto_start(pkg, trace)
    log["launch_cmd_ns"] = launch(pkg)
    time.sleep(3)
    p = (sh(f"pidof {pkg}").split() or [None])[0]
    G.run([("tap", *LOG_IN), ("sleep", 2500)])
    G.run([s for _ in range(taps) for s in (("tap", *EYE), ("sleep", 900))])
    G.run([("tap", *TAB_ACTIVITY), ("sleep", 2500)])
    G.run([s for i in range(taps) for s in (("tap", *CHIPS[i % 4]), ("sleep", 900))])
    fs, fsched = flings_steps(); G.run(fs)
    ds, dsched = drag_steps(); G.run(ds)
    log["gestures"] = {"taps": taps, "flings": fsched, "drags": dsched}
    perfetto_stop()
    lg = logcat(); log["markers"] = markers(lg); log["alive"] = (sh(f"pidof {pkg}").split() or [None])[0] == p
    log["crash"] = "FATAL EXCEPTION" in lg and pkg in lg
    # Memory segment (not used for any frame metric): 5 flings with PSS sampled, then PSS 10 s after the last fling.
    log["launch_cmd_ns"] = log["markers"].get("launch_cmd")
    if not warmup:
        name, a, b, ms = FLINGS[1]
        G.start([s for k in range(5) for s in (("swipe", MID_X, a if k % 2 == 0 else b, MID_X, b if k % 2 == 0 else a, ms), ("sleep", 1500))])
        samples = []
        while not G.done() and time.time() - G.t0 < G.budget:
            v = pss_mb(pkg); samples.append(v)
        log["pss_fling_mb"] = [s for s in samples if s]
        time.sleep(10); log["pss_after_mb"] = pss_mb(pkg)
    subprocess.run(ADB + ["pull", trace, str(d / f"{rid}.pb")], capture_output=True)
    sh(f"am force-stop {pkg}")
    return log


def run_firsttap(app, d, rid):
    pkg = package(app); trace = "/data/misc/perfetto-traces/v3.pb"; log = {"app": app, "run": rid, "type": "firsttap"}
    perfetto_start(pkg, trace)
    sh(f"am force-stop {pkg}"); keepawake(black=True); time.sleep(1.5); subprocess.run(ADB + ["logcat", "-c"])
    # Log in every 50 ms (a 40 ms tap + 10 ms) for 6 s, sent before the launch so the first tap lands at once.
    G.start([s for _ in range(120) for s in (("tap", *LOG_IN), ("sleep", 10))])
    log["launch_cmd_ns"] = mono_ns()
    sh(f"monkey -p {pkg} -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1")
    G.wait(); time.sleep(1)
    perfetto_stop()
    lg = logcat(); log["markers"] = markers(lg); log["launch_cmd_ns"] = log["markers"].get("launch_cmd")
    subprocess.run(ADB + ["pull", trace, str(d / f"{rid}.pb")], capture_output=True)
    sh(f"am force-stop {pkg}")
    return log


def run_recorded(app, d, rid, kind="recorded"):
    pkg = package(app); trace = "/data/misc/perfetto-traces/v3.pb"; video = "/sdcard/v3rec.mp4"
    log = {"app": app, "run": rid, "type": kind}
    perfetto_start(pkg, trace)
    sh(f"am force-stop {pkg}"); keepawake(); time.sleep(1.5); subprocess.run(ADB + ["logcat", "-c"])
    sh(f"rm -f {video}")
    rec = subprocess.Popen(ADB + ["shell", f"screenrecord --bit-rate 20000000 --time-limit 170 {video}"])
    time.sleep(1.5)
    log["launch_cmd_ns"] = mono_ns()
    sh(f"monkey -p {pkg} -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1")
    time.sleep(3)
    G.run([("tap", *LOG_IN), ("sleep", 2500)])
    if kind == "recorded":
        G.run([s for _ in range(10) for s in (("tap", *EYE), ("sleep", 900))])
        G.run([("tap", *TAB_ACTIVITY), ("sleep", 2500)])
        G.run([s for i in range(8) for s in (("tap", *CHIPS[i % 4]), ("sleep", 900))])
        fs, fsched = flings_steps(); G.run(fs)
        log["gestures"] = {"taps": 10, "chips": 8, "flings": fsched}
    else:  # drag block
        G.run([("tap", *TAB_ACTIVITY), ("sleep", 2500)])
        ds, dsched = drag_steps(6); G.run(ds)
        log["gestures"] = {"drags": dsched}
    time.sleep(0.5)
    sh("pkill -INT screenrecord"); rec.wait(timeout=30); time.sleep(1)
    perfetto_stop()
    lg = logcat(); log["markers"] = markers(lg); log["launch_cmd_ns"] = log["markers"].get("launch_cmd")
    subprocess.run(ADB + ["pull", trace, str(d / f"{rid}.pb")], capture_output=True)
    subprocess.run(ADB + ["pull", video, str(d / f"{rid}.mp4")], capture_output=True)
    sh(f"rm -f {video}; am force-stop {pkg}")
    return log


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--apps", default=",".join(APPS)); a.add_argument("--rounds", type=int, default=6)
    a.add_argument("--first-round", type=int, default=0); a.add_argument("--out", default="mi11xpro-v3")
    a.add_argument("--phase", default="main", choices=["main", "drag"]); a.add_argument("--seed", type=int, default=20261220)
    a.add_argument("--no-warmup", action="store_true")
    a.add_argument("--kinds", default="timed,firsttap,recorded", help="main phase: which run types (a recheck may run a subset)")
    a = a.parse_args(); apps = a.apps.split(",")
    d = ROOT / "results/v3/android/data" / a.out; d.mkdir(parents=True, exist_ok=True)
    raw = ROOT / "results/v3/android/raw"; raw.mkdir(parents=True, exist_ok=True)
    out = open(raw / f"{a.out}-runs.jsonl", "a")
    while True:  # hold the phone for the whole session
        try: os.mkdir(LOCK); break
        except FileExistsError: time.sleep(5)
    try:
        subprocess.run(ADB + ["logcat", "-G", "16M"], capture_output=True)
        sh("cmd display set-brightness 0.4; cmd notification set_dnd on; cmd connectivity airplane-mode enable")
        env = {"device": sh("getprop ro.product.model").strip(), "input": INPUT, "android": sh("getprop ro.build.version.release").strip(),
               "refresh": re.search(r"mActiveRenderFrameRate=([\d.]+)", sh("dumpsys display")).group(1),
               "seed": a.seed, "phase": a.phase}
        def write(log, r):
            log |= env | battery() | {"round": r, "time": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
                                      "host_load_1m": round(os.getloadavg()[0], 2)}
            json.dump(log, open(d / f"{log['run']}.json", "w"))
            out.write(json.dumps(log) + "\n"); out.flush()
            print({k: v for k, v in log.items() if k not in ("gestures", "pss_fling_mb")}, flush=True)
        if a.phase == "main" and not a.no_warmup and a.first_round == 0:
            for app in apps:
                sh(f"cmd package compile -m speed -f {package(app)}")
                try: write(run_timed(app, d, f"warmup-{app}", taps=4, warmup=True) | {"warmup": True}, -1)
                except Exception as e: print("warm-up", app, repr(e), flush=True)
        for r in range(a.first_round, a.rounds):
            order = apps[:]; random.Random(a.seed * 100 + r + (50 if a.phase == "drag" else 0)).shuffle(order)
            print("round", r, order, flush=True)
            for app in order:
                if a.phase == "drag" and r == 0: sh(f"cmd package compile -m speed -f {package(app)}")
                runs = [x for x in [("timed", run_timed), ("firsttap", run_firsttap), ("recorded", run_recorded)] if x[0] in a.kinds.split(",")] if a.phase == "main" \
                    else [("dragrec", lambda app, d, rid: run_recorded(app, d, rid, kind="dragrec"))]
                for kind, fn in runs:
                    rid = f"r{r}-{app}-{kind}"
                    # Repeat rule: a run with missing gestures (or one that failed) is repeated at once, up to 2 times,
                    # for any app. Every attempt is kept: the replaced ones are renamed <run>-attempt<k> and logged.
                    for attempt in range(3):
                        pre = {}; thermal_ok(pre)
                        try: log = fn(app, d, rid)
                        except Exception as e:
                            log = {"app": app, "run": rid, "type": kind, "error": repr(e)}
                            sh(f"am force-stop {package(app)}"); perfetto_stop()
                        why = log.get("error")
                        if not why:
                            try: why = gestures_missing(log, d)
                            except Exception as e: print("gesture check failed", rid, repr(e), flush=True)
                        log["attempt"] = attempt
                        if why and attempt < 2:
                            log["repeated_because"] = why; log["run"] = f"{rid}-attempt{attempt}"
                            for ext in ("pb", "mp4"):
                                if (d / f"{rid}.{ext}").exists(): (d / f"{rid}.{ext}").rename(d / f"{rid}-attempt{attempt}.{ext}")
                            write(log | pre, r); keepawake(); print("repeating", rid, why, flush=True); continue
                        write(log | pre, r); keepawake(); break
    finally:
        keepawake()
        try: os.rmdir(LOCK)
        except OSError: pass


if __name__ == "__main__": main()
