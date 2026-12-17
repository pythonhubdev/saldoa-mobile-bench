#!/usr/bin/env python3
"""Android benchmark for the SPEC2 screens (Welcome, Home, Activity). See METHODOLOGY.md.

Each round launches every app cold, then walks one fixed flow inside a single Perfetto trace:
  Welcome -> Log in -> Home -> eye toggle x20 -> Activity tab -> filter chips x20 -> flings x16 -> slow drags x6.
Everything is read from what reached the screen (SurfaceFlinger's present fences for the app's layers) and from the
time the app received each input event (ViewRootImpl's deliverInputEvent, which carries the event's own timestamp).
Nothing depends on how a framework schedules its threads, so every framework is measured the same way.

    .toolchains/venv/bin/python tools/bench2_android.py --rounds 6 --out emu1
"""
import argparse, json, os, re, subprocess, tempfile, time
from pathlib import Path
from perfetto.trace_processor import TraceProcessor

ROOT = Path(__file__).resolve().parent.parent
ADB = [os.path.expanduser("~/Library/Android/sdk/platform-tools/adb"), "-s", os.environ.get("SERIAL", "emulator-5560")]
APPS = ["flutter", "reactnative", "loom", "nitroui", "one", "nsh", "nshrust", "whisker", "exact"]
PACKAGES = {"whisker": "com.saldoa.bench.whisker"}  # the rest are in.saldoa.bench.<app>


def package(app): return PACKAGES.get(app, f"in.saldoa.bench.{app}")
TRACE = "/data/misc/perfetto-traces/saldoa2.pb"
CFG = """buffers { size_kb: 131072 fill_policy: RING_BUFFER }
data_sources { config { name: "android.surfaceflinger.frame" } }
data_sources { config { name: "linux.process_stats" process_stats_config { scan_all_processes_on_start: true } } }
data_sources { config { name: "linux.ftrace" ftrace_config { atrace_apps: "%s" atrace_categories: "input" atrace_categories: "view" } } }
duration_ms: 180000
"""
# Pixel 9 emulator, 1080 x 2424. Each point is inside the control in every app (checked on screenshots).
LOG_IN, EYE, TAB_ACTIVITY = (835, 2203), (734, 216), (324, 2290)
CHIPS = [(281, 508), (515, 508), (799, 508), (94, 508)]  # Money out, Money in, To review, All
# Swipes: fling from/to and drag from/to, as y positions on the list (x is the screen's middle).
FLING, DRAG, MID_X = (2000, 900), (1900, 900), 540
# Another device: POINTS='{"LOG_IN": [x, y], ...}' with any of the names above.
for _k, _v in json.loads(os.environ.get("POINTS", "{}")).items():
    globals()[_k] = [tuple(c) for c in _v] if _k == "CHIPS" else tuple(_v) if isinstance(_v, list) else _v
VSYNC_MS = 1000 / float(os.environ.get("HZ", "60"))
# INPUT=gesture: taps and swipes go through tools/gesture (an accessibility service) instead of `input`, for phones
# that refuse `adb shell input` (MIUI/HyperOS without "USB debugging (Security settings)").
GESTURE = os.environ.get("INPUT") == "gesture"


def sh(cmd, **kw):
    return subprocess.run(ADB + ["shell", cmd], capture_output=True, text=True, timeout=300, **kw).stdout


def act(steps):
    """Runs input steps in order: ("tap", x, y), ("swipe", x1, y1, x2, y2, ms) or ("sleep", ms). Returns when done."""
    if not GESTURE:
        sh("; ".join(f"input tap {s[1]} {s[2]}" if s[0] == "tap" else f"input swipe {' '.join(map(str, s[1:]))}"
                     if s[0] == "swipe" else f"sleep {s[1] / 1000}" for s in steps))
        return
    run_id = str(time.monotonic_ns())
    script = ";".join(" ".join(map(str, s)) for s in steps)
    sh(f"am broadcast -a in.saldoa.bench.gesture.RUN -p in.saldoa.bench.gesture --es id {run_id} --es script '{script}'")
    budget = sum(s[1] / 1000 if s[0] == "sleep" else (s[5] if s[0] == "swipe" else 40) / 1000 + 0.2 for s in steps) + 30
    t0 = time.time()
    while time.time() - t0 < budget:
        time.sleep(0.3)
        if f"GESTURE_DONE {run_id}" in subprocess.run(ADB + ["logcat", "-d", "-s", "SaldoaGesture:I"], capture_output=True, text=True).stdout:
            return
    raise RuntimeError("gesture script timed out: is the Saldoa bench gestures accessibility service on?")


def activity(pkg): return sh(f"cmd package resolve-activity --brief -c android.intent.category.LAUNCHER {pkg}").strip().splitlines()[-1]
def pid(pkg): return (sh(f"pidof {pkg}").split() or [None])[0]


def cpu_ms(p):
    """The app process's CPU time so far (user + system, all threads), from /proc: ticks of 10 ms."""
    f = sh(f"cat /proc/{p}/stat").rsplit(")", 1)[-1].split()
    return (int(f[11]) + int(f[12])) * 10


def pss_mb(pkg):
    m = re.search(r"TOTAL PSS:\s+(\d+)", sh(f"dumpsys meminfo -s {pkg}"))
    return int(m.group(1)) / 1024 if m else None


def pct(xs, p):
    """Nearest-rank percentile."""
    if not xs: return None
    s = sorted(xs); return s[min(len(s) - 1, max(0, round(p / 100 * len(s) + .5) - 1))]


def read_trace(pkg):
    with tempfile.NamedTemporaryFile(suffix=".pb") as f:
        f.write(subprocess.run(ADB + ["exec-out", "cat", TRACE], capture_output=True).stdout); f.flush()
        tp = TraceProcessor(trace=f.name)
        q = lambda s: list(tp.query(s))
        # Every frame shown on the app's own surfaces (the window, and a SurfaceView if the framework draws into one).
        presents = [r.t for r in q(
            "select distinct to_monotonic(ts) t from frame_slice where name='PresentFenceSignaled' "
            f"and layer_name like '%{pkg}%' and layer_name not like '%Splash%' order by 1")]
        queued = [r.t for r in q(
            "select distinct to_monotonic(ts) t from frame_slice where name='Queue' "
            f"and layer_name like '%{pkg}%' and layer_name not like '%Splash%' order by 1")]
        events = [(r.name, r.t) for r in q(
            "select s.name, to_monotonic(s.ts) t from slice s join thread_track tt on s.track_id = tt.id "
            f"join thread using(utid) join process p using(upid) where p.name = '{pkg}' "
            "and (s.name like 'deliverInputEvent%' or s.name like 'dispatchInputEvent MotionEvent%') order by s.ts")]
        tp.close()
    # Pair each dispatchInputEvent (which names the action) with the deliverInputEvent inside it (which has the time).
    ups, downs, action = [], [], None
    if not any(n.startswith("dispatchInputEvent") for n, _ in events):
        # Older Android (14 on the Mi 11X Pro) traces only deliverInputEvent, without the action. Every gesture the
        # harness sends is one finger down, moves, up, and gestures are at least 600 ms apart, so a run of events with
        # no gap over 300 ms is one gesture: its first event is the DOWN and its last the UP.
        evs = [(int(m.group(1)), t) for n, t in events if (m := re.search(r"eventTimeNano=(\d+)", n))]
        evs.sort()
        start = 0
        for i in range(1, len(evs) + 1):
            if i == len(evs) or evs[i][0] - evs[i - 1][0] > 300e6:
                downs.append(evs[start]); ups.append(evs[i - 1]); start = i
        return presents, queued, downs, ups
    for name, t in events:
        if name.startswith("dispatchInputEvent"):
            action = "UP" if "ACTION_UP" in name else "DOWN" if "ACTION_DOWN" in name else None
        elif action:
            m = re.search(r"eventTimeNano=(\d+)", name)
            if m: (ups if action == "UP" else downs).append((int(m.group(1)), t))
            action = None
    return presents, queued, downs, ups


def response(presents, queued, ev, receive, after=None):
    """Input-to-render: from the event's own time to the first frame of the app shown after the app received it.
    For a navigation, the frame is the first one at or after the screen's marker (that frame holds the screen)."""
    floor = max(receive, after or 0)
    p = next((x for x in presents if x > floor), None)
    q = next((x for x in queued if x > receive), None)
    if p is None or p - ev > 3e9: return None
    return {"total": (p - ev) / 1e6, "to_queue": (q - ev) / 1e6 if q and q <= p else None}


def motion(presents, start, end):
    """Frames of one continuous motion that begins at `start`: every present until the screen goes still (a gap
    of 250 ms) or `end`. Returns the frame intervals."""
    ps = [p for p in presents if start <= p <= end]
    gaps = []
    for a, b in zip(ps, ps[1:]):
        if b - a > 250e6: break
        gaps.append((b - a) / 1e6)
    return gaps


def dropped(gaps):
    """Frames the display wanted but the app did not deliver: an interval of n vsyncs drops n - 1."""
    return sum(max(0, round(g / VSYNC_MS) - 1) for g in gaps)


def marker_times(pkg, names):
    log = subprocess.run(ADB + ["logcat", "-d", "-v", "monotonic"], capture_output=True, text=True, errors="replace").stdout
    out = {}
    for line in log.splitlines():
        for n in names:
            if n not in out and f"SALDOABENCH {n}" in line:
                out[n] = int(float(line.split()[0]) * 1e9)
    return out


def run_once(app, flings=16, drags=6, taps=20):
    pkg = package(app)
    sh(f"am force-stop {pkg}; am start -W -a android.intent.action.MAIN -c android.intent.category.HOME"); time.sleep(2)
    subprocess.run(ADB + ["logcat", "-c"])
    sh(f"perfetto -c - --txt -o {TRACE} --background-wait", input=CFG % pkg)
    t_start = time.time()
    total = int(re.search(r"TotalTime: (\d+)", sh(f"am start -W -n {activity(pkg)}")).group(1))
    started = float(sh("cat /proc/uptime").split()[0])  # rough; the launch number comes from markers below
    time.sleep(3)
    p = pid(pkg)
    act([("tap", *LOG_IN)]); time.sleep(3)
    pss_home = pss_mb(pkg)
    # CPU per tap and per fling, as on the iPhone: the app's CPU time over each block, divided by its taps or flings.
    c0 = cpu_ms(p)
    act([s for _ in range(taps) for s in (("tap", *EYE), ("sleep", 600))])
    c1 = cpu_ms(p)
    act([("tap", *TAB_ACTIVITY)]); time.sleep(3)
    c2 = cpu_ms(p)
    act([s for i in range(taps) for s in (("tap", *CHIPS[i % 4]), ("sleep", 800))])
    c3 = cpu_ms(p)
    # Flings: a 120 ms swipe of 1100 px, eight down then eight up; long enough apart for the list to come to rest.
    a, b = FLING
    act([s for f, t in [(a, b)] * (flings // 2) + [(b, a)] * (flings // 2) for s in (("swipe", MID_X, f, MID_X, t, 120), ("sleep", 2200))])
    c4 = cpu_ms(p)
    # Slow drags: the finger moves 1000 px over 1 s, so every frame is driven by input, not by a fling animation.
    a, b = DRAG
    act([s for f, t in [(a, b), (b, a)] * (drags // 2) for s in (("swipe", MID_X, f, MID_X, t, 1000), ("sleep", 1000))])
    time.sleep(1)
    pss_scrolled = pss_mb(pkg)
    alive = pid(pkg) == p
    sh("kill -TERM $(pidof perfetto); while pidof perfetto >/dev/null; do sleep 0.1; done")
    presents, queued, downs, ups = read_trace(pkg)
    marks = marker_times(pkg, ["welcome_ready", "home_ready", "activity_ready"])
    # The launch intent's time: ActivityTaskManager logs it; its monotonic time is in logcat too.
    log = subprocess.run(ADB + ["logcat", "-d", "-v", "monotonic"], capture_output=True, text=True, errors="replace").stdout
    launch_t = next((int(float(l.split()[0]) * 1e9) for l in log.splitlines() if "START u0" in l and pkg in l), None)
    row = {"displayed_ms": total, "alive": alive, "home_pss_mb": pss_home, "scrolled_pss_mb": pss_scrolled,
           "ups": len(ups), "presents": len(presents),
           "eye_cpu_ms": (c1 - c0) / taps, "chip_cpu_ms": (c3 - c2) / taps, "fling_cpu_ms": (c4 - c3) / flings}
    if launch_t and "welcome_ready" in marks:
        w = next((x for x in presents if x >= marks["welcome_ready"]), None)
        row["launch_ms"] = max((w - launch_t) / 1e6, total) if w else None
    # The flow's taps, in order: Log in, 20 eye toggles, the Activity tab, 20 chips, then the swipes.
    expected = 1 + taps + 1 + taps + flings + drags
    row["input_events_ok"] = len(ups) == expected
    if len(ups) >= expected:
        login, eyes, tab, chips = ups[0], ups[1:1 + taps], ups[1 + taps], ups[2 + taps:2 + 2 * taps]
        swipes = ups[2 + 2 * taps:]
        sdowns = downs[2 + 2 * taps:]
        r = response(presents, queued, *login, after=marks.get("home_ready"))
        row["login_to_home_ms"] = r and r["total"]
        r = response(presents, queued, *tab, after=marks.get("activity_ready"))
        row["tab_to_activity_ms"] = r and r["total"]
        for name, evs in (("eye", eyes), ("chip", chips)):
            rs = [response(presents, queued, *e) for e in evs]
            row[f"{name}_ms"] = [x["total"] for x in rs if x]
            row[f"{name}_to_queue_ms"] = [x["to_queue"] for x in rs if x and x["to_queue"] is not None]
        fl, dr = [], []
        for i, (d, u) in enumerate(zip(sdowns, swipes)):
            end = sdowns[i + 1][1] if i + 1 < len(sdowns) else 1e30
            gaps = motion(presents, d[1], end)
            (fl if i < flings else dr).append(gaps)
        row["fling_gaps_ms"] = [g for gs in fl for g in gs]
        row["fling_frames"] = [len(gs) + 1 for gs in fl]
        row["fling_dropped"] = [dropped(gs) for gs in fl]
        row["drag_gaps_ms"] = [g for gs in dr for g in gs]
        row["drag_dropped"] = [dropped(gs) for gs in dr]
    return row


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--apps", default=",".join(APPS)); a.add_argument("--rounds", type=int, default=6)
    a.add_argument("--first-round", type=int, default=0, help="continue a stopped run: its rounds keep their order")
    a.add_argument("--out", default="emu"); a.add_argument("--kind", default="emulator")
    a = a.parse_args(); apps = a.apps.split(",")
    raw = ROOT / "results/android2/raw"; raw.mkdir(parents=True, exist_ok=True)
    out = open(raw / f"{a.out}.jsonl", "a")
    device = sh("getprop ro.product.model").strip()
    for app in apps:  # AOT compile the Java/Kotlin side so ART's JIT is not a variable; one run thrown away
        sh(f"cmd package compile -m speed -f {package(app)}")
        try: run_once(app, flings=2, drags=2, taps=2)
        except Exception as e: print("warm-up", app, e)
    for r in range(a.first_round, a.rounds):
        order = apps[r % len(apps):] + apps[:r % len(apps)]
        if r % 2: order.reverse()
        for app in order:
            waited = 0
            while os.getloadavg()[0] > 12 and waited < 300: time.sleep(10); waited += 10
            try: row = run_once(app)
            except Exception as e: row = {"error": repr(e)}
            row |= {"app": app, "round": r, "device": device, "kind": a.kind,
                    "time": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "host_load_1m": round(os.getloadavg()[0], 2)}
            out.write(json.dumps(row) + "\n"); out.flush()
            brief = {k: (round(v, 1) if isinstance(v, float) else v) for k, v in row.items() if not isinstance(v, list)}
            brief |= {k: f"p50 {pct(v, 50):.1f} p95 {pct(v, 95):.1f}" for k, v in row.items() if isinstance(v, list) and v and k.endswith("_ms")}
            print(brief, flush=True)
            sh(f"am force-stop {package(app)}")


if __name__ == "__main__": main()
