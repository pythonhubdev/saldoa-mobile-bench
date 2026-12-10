#!/usr/bin/env python3
"""Android Emulator benchmark for the Saldoa screens. Appends one JSON line per measurement to results/android/raw/*.jsonl.

    .toolchains/venv/bin/python tools/bench_android.py --rounds 5 --launches 4 --out run1
"""
import argparse, json, os, re, subprocess, sys, tempfile, time
from pathlib import Path
from perfetto.trace_processor import TraceProcessor

ROOT = Path(__file__).resolve().parent.parent
ADB = [os.path.expanduser("~/Library/Android/sdk/platform-tools/adb"), "-s", os.environ.get("SERIAL", "emulator-5560")]
APPS = ["flutter", "dartnative", "nsh", "nshrust", "exact", "reactnative", "loom", "whisker", "nitroui"]
TRACE = "/data/misc/perfetto-traces/saldoa.pb"
CFG = """buffers { size_kb: 65536 fill_policy: RING_BUFFER }
data_sources { config { name: "android.surfaceflinger.frame" } }
duration_ms: 90000
"""
# One coordinate per control: inside the control in every app (checked by eye).
TAB_ACTIVITY, RANGE_Y, FILTER_Y = (810, 2280), 710, 404
CELL_X = [175, 418, 662, 905]


def package(app): return ("com" if app == "whisker" else "in") + f".saldoa.bench.{app}"


def emulator_priority():
    """macOS drops a windowed emulator to priority 4 when the display sleeps, which is 4x slower. Normal is 31 or more."""
    out = subprocess.run(["ps", "-axo", "pri,comm"], capture_output=True, text=True).stdout
    return min([int(l.split()[0]) for l in out.splitlines() if "qemu-system" in l], default=None)


def sh(cmd, **kw):
    return subprocess.run(ADB + ["shell", cmd], capture_output=True, text=True, timeout=120, **kw).stdout


def activity(pkg):
    return sh(f"cmd package resolve-activity --brief -c android.intent.category.LAUNCHER {pkg}").strip().splitlines()[-1]


def pid(pkg): return sh(f"pidof {pkg}").split()[0]


def cpu_ms(p):
    f = sh(f"cat /proc/{p}/stat").rsplit(")", 1)[1].split()
    return (int(f[11]) + int(f[12])) * 10  # clock tick = 10 ms


def pss_mb(pkg):
    m = re.search(r"TOTAL PSS:\s+(\d+)", sh(f"dumpsys meminfo -s {pkg}"))
    return int(m.group(1)) / 1024


class Trace:
    def __enter__(self):
        sh(f"perfetto -c - --txt -o {TRACE} --background-wait", input=CFG)
        return self

    def __exit__(self, *_):
        sh("kill -TERM $(pidof perfetto); while pidof perfetto >/dev/null; do sleep 0.1; done")

    def presents(self, pkg):
        """Present times (epoch seconds) of every frame on the app's own surfaces."""
        with tempfile.NamedTemporaryFile(suffix=".pb") as f:
            f.write(subprocess.run(ADB + ["exec-out", "cat", TRACE], capture_output=True).stdout)
            f.flush()
            tp = TraceProcessor(trace=f.name)
            rows = list(tp.query(
                "select distinct to_realtime(ts) t, layer_name l from frame_slice where name='PresentFenceSignaled' "
                f"and layer_name like '%{pkg}%' and layer_name not like '%Splash%' order by 1"))
            tp.close()
        return [(r.t / 1e9, r.l) for r in rows]


def launch(app, trace=True):
    pkg = package(app)
    sh(f"am force-stop {pkg}; input keyevent HOME")
    time.sleep(2)
    subprocess.run(ADB + ["logcat", "-c"])
    act = activity(pkg)
    with Trace() as t:
        total = int(re.search(r"TotalTime: (\d+)", sh(f"am start -W -n {act}")).group(1))
        time.sleep(4)
        cpu = cpu_ms(pid(pkg))
        # SurfaceFlinger reports a frame's fence only once a later frame arrives, so nudge a still screen.
        sh(f"input tap {CELL_X[1]} {RANGE_Y}; sleep 0.4; input tap {CELL_X[0]} {RANGE_Y}; sleep 0.4")
    log = subprocess.run(ADB + ["logcat", "-d", "-v", "epoch"], capture_output=True, text=True, errors="replace").stdout
    start = marker = None
    for line in log.splitlines():
        if start is None and "START u0" in line and pkg in line: start = float(line.split()[0])
        if marker is None and "SALDOABENCH home_ready" in line: marker = float(line.split()[0])
    presents = [p for p, _ in t.presents(pkg)]
    ready = None
    if start and marker:
        after = [p for p in presents if marker <= p <= marker + 1.5]
        before = [p for p in presents if start <= p < marker]
        # No frame soon after the marker: the marked content was in the last frame presented before it.
        shown = after[0] if after else before[-1] if before else None
        ready = max((shown - start) * 1000, total) if shown else None
    return {"displayed_ms": total, "marker_ms": (marker - start) * 1000 if marker else None, "ready_ms": ready, "launch_cpu_ms": cpu}


def measure(pkg, p, script, settle=1.0, trace=True):
    """Runs an on-device input script; returns CPU and frame numbers for it."""
    c0 = cpu_ms(p)
    with Trace() as t:
        t0 = float(sh("date +%s.%N")); sh(script); t1 = float(sh("date +%s.%N"))
        time.sleep(settle)
    c1 = cpu_ms(p)
    ts = [x for x, _ in t.presents(pkg) if t0 <= x <= t1 + settle]
    return c1 - c0, ts, t1 - t0


def frames(ts):
    """Smoothness of continuous motion. Gaps over 500 ms are idle, not frames."""
    gaps = [(b - a) * 1000 for a, b in zip(ts, ts[1:]) if 0.001 < b - a <= 0.5]
    if len(gaps) < 10: return {"frames": len(ts)}
    moving, g = sum(gaps), sorted(gaps)
    return {"frames": len(ts), "moving_ms": moving, "fps": 1000 * len(gaps) / moving,
            "p50_gap_ms": g[len(g) // 2], "p95_gap_ms": g[int(.95 * len(g))], "max_gap_ms": g[-1],
            "hitch_ms_per_s": 1000 * sum(max(0, x - 1000 / 60 * 1.1) for x in gaps) / moving}


def session(app):
    """One pass over both screens, in a fresh process already launched by launch()."""
    pkg = package(app); p = pid(pkg); out = {"home_pss_mb": pss_mb(pkg)}
    taps = "; ".join(f"input tap {CELL_X[(i + 1) % 4]} {RANGE_Y}; sleep 0.4" for i in range(12))
    cpu, ts, _ = measure(pkg, p, taps)
    out["range_cpu_ms_per_tap"], out["range_frames"] = cpu / 12, len(ts)
    cpu, ts, _ = measure(pkg, p, f"input tap {TAB_ACTIVITY[0]} {TAB_ACTIVITY[1]}", settle=2)
    out["open_activity_cpu_ms"] = cpu
    fling = "; ".join("input swipe 540 1900 540 700 120; sleep 0.7" for _ in range(12))
    cpu, ts, secs = measure(pkg, p, fling, settle=0)
    out |= {f"scroll_{k}": v for k, v in frames(ts).items()}
    out["scroll_cpu_pct"] = cpu / (secs * 10)
    out["scroll_secs"] = secs
    time.sleep(2)
    out["scrolled_pss_mb"] = pss_mb(pkg)
    taps = "; ".join(f"input tap {CELL_X[i]} {FILTER_Y}; sleep 0.6" for i in [1, 2, 3, 0] * 3)
    cpu, ts, _ = measure(pkg, p, taps)
    out["filter_cpu_ms_per_tap"], out["filter_frames"] = cpu / 12, len(ts)
    out["alive"] = p == (sh(f"pidof {pkg}").split() or [""])[0]
    return out


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--apps", default=",".join(APPS)); a.add_argument("--rounds", type=int, default=5)
    a.add_argument("--launches", type=int, default=4); a.add_argument("--out", default="run")
    a = a.parse_args(); apps = a.apps.split(",")
    raw = ROOT / "results/android/raw"; raw.mkdir(parents=True, exist_ok=True)
    out = open(raw / f"{a.out}.jsonl", "a")
    def put(**row):
        row |= {"time": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "host_load_1m": round(os.getloadavg()[0], 2),
                "emulator_priority": emulator_priority()}
        out.write(json.dumps(row) + "\n"); out.flush()
        print({k: (round(v, 1) if isinstance(v, float) else v) for k, v in row.items()}, flush=True)
    for app in apps:  # everything AOT compiled, so ART's JIT is not a variable; then one launch thrown away
        print(app, sh(f"cmd package compile -m speed -f {package(app)}").strip())
        launch(app); sh(f"am force-stop {package(app)}")
    for r in range(a.rounds):
        order = apps[r % len(apps):] + apps[:r % len(apps)]
        if r % 2: order.reverse()
        for app in order:
            waited = 0
            while os.getloadavg()[0] > 12 and waited < 300:  # let a busy host settle
                time.sleep(10); waited += 10
            try:
                for n in range(a.launches): put(kind="launch", app=app, round=r, n=n, **launch(app))
                put(kind="session", app=app, round=r, **session(app))
            except Exception as e:
                put(kind="error", app=app, round=r, error=repr(e))
            sh(f"am force-stop {package(app)}")


if __name__ == "__main__": main()
