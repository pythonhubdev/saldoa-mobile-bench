#!/usr/bin/env python3
"""v2 iPhone frame pass: Instruments (xctrace, Animation Hitches) records the whole phone while Trace2Tests runs the
journey (Log in, 16 eye taps on Home, Activity tab, 16 filter-chip taps, 12 flings), one app at a time.

    python3 tools/bench2_iphone_trace.py --device UDID --apps-dir DIR --apps nshrust,flutter --rounds 2 --out iphone1-frames

XCTHitchMetric reports zero for every app on this iPhone, so frames come from the trace instead:
- hitches: Instruments' own hitch table (a frame shown later than its deadline), rows attributed to the app's process;
- frames: every swap of the built-in display (the app is the only thing drawing in the foreground).
Each phase is cut by the test's own PHASE lines (Unix times), aligned with the trace's start date.
"""
import argparse, json, os, plistlib, re, subprocess, tempfile, time, shutil
import xml.etree.ElementTree as ET
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RUNNER = ROOT / "tools/ios-runner"
POINTS = {"LOGIN": "336,840", "EYE": "299,87", "TAB": "130,875", "CHIP_Y": "198", "CHIP_X": "36,107,196,304"} | json.loads(os.environ.get("POINTS", "{}"))
TAPS = {"eye": 16, "chips": 16, "fling": 12}


def run(*cmd, **kw): return subprocess.run(cmd, capture_output=True, text=True, **({"timeout": 1200} | kw))


def rows(trace, schema):
    """Rows of one trace table as lists of (tag, text, fmt), with xctrace's id/ref sharing resolved."""
    x = run("xcrun", "xctrace", "export", "--input", str(trace), "--xpath", f'/trace-toc/run[@number="1"]/data/table[@schema="{schema}"]').stdout
    root = ET.fromstring(x)
    # ids can sit on nested elements too, and a ref can come before a later row; index every id in the table first
    seen, out = {e.attrib["id"]: e for e in root.iter() if "id" in e.attrib}, []
    for row in root.iter("row"):
        cells = []
        for c in row:
            if "ref" in c.attrib: c = seen[c.attrib["ref"]]
            elif "id" in c.attrib: seen[c.attrib["id"]] = c
            cells.append(c)
        out.append(cells)
    return out


def analyse(trace, exe, phases):
    toc = run("xcrun", "xctrace", "export", "--input", str(trace), "--toc").stdout
    t0 = datetime.fromisoformat(re.search(r"<start-date>([^<]+)</start-date>", toc).group(1)).timestamp()
    hitches = []  # (start s since trace start, duration ms) for the app's process
    for cells in rows(trace, "hitches"):
        proc = cells[2].attrib.get("fmt", "")
        if proc.startswith(exe + " ("): hitches.append((int(cells[0].text) / 1e9, int(cells[1].text) / 1e6))
    hitches = sorted(set(hitches))
    swaps = sorted({int(c[0].text) / 1e9 for c in rows(trace, "displayed-surfaces-interval") if c[3].attrib.get("fmt", "").startswith("Built-In")})
    out = {}
    for name, (a, b) in phases.items():
        a, b = a - t0, b - t0
        h = [d for s, d in hitches if a <= s < b]
        frames = [s for s in swaps if a <= s < b]
        out[name] = {"seconds": b - a, "frames": len(frames), "hitches": len(h), "hitch_ms": sum(h),
                     "hitch_durations_ms": [round(d, 2) for d in h],
                     "intervals_ms": [round((y - x) * 1000, 3) for x, y in zip(frames, frames[1:])]}
    return out


def main():
    a = argparse.ArgumentParser(); a.add_argument("--device", required=True); a.add_argument("--apps-dir", required=True)
    a.add_argument("--apps", required=True); a.add_argument("--rounds", type=int, default=2); a.add_argument("--out", default="iphone-frames")
    a = a.parse_args(); apps = a.apps.split(",")
    xctestrun = next((RUNNER / "build/dev/Build/Products").glob("*iphoneos*.xctestrun"))
    out = open(ROOT / f"results/ios2/raw/{a.out}.jsonl", "a")
    for r in range(a.rounds):
        order = apps[r % len(apps):] + apps[:r % len(apps)]
        if r % 2: order.reverse()
        for app in order:
            path = Path(a.apps_dir) / f"{app}.app"
            info = plistlib.loads((path / "Info.plist").read_bytes())
            bundle, exe = info["CFBundleIdentifier"], info["CFBundleExecutable"]
            assert bundle.startswith("in.saldoa.bench.")
            i = run("xcrun", "devicectl", "device", "install", "app", "--device", a.device, str(path))
            if i.returncode: print(app, "install failed", i.stderr[-300:], flush=True); continue
            time.sleep(15)
            work = Path(tempfile.mkdtemp()); trace = work / "t.trace"
            rec = subprocess.Popen(["xcrun", "xctrace", "record", "--device", a.device, "--template", "Animation Hitches", "--all-processes",
                                    "--time-limit", "120s", "--output", str(trace)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
            time.sleep(8)
            env = os.environ | {"TEST_RUNNER_BUNDLE_ID": bundle} | {f"TEST_RUNNER_{k}": v for k, v in POINTS.items()}
            t = run("xcodebuild", "test-without-building", "-xctestrun", str(xctestrun), "-destination", f"id={a.device}",
                    "-only-testing:SaldoaBenchUITests/Trace2Tests/testJourney", env=env)
            rec.wait()
            phases = {m.group(1): (float(m.group(2)), float(m.group(3))) for m in re.finditer(r"PHASE (\w+) ([\d.]+) ([\d.]+)", t.stdout)}
            row = {"app": app, "bundle": bundle, "round": r, "exit": t.returncode, "time": time.strftime("%Y-%m-%dT%H:%M:%S%z")}
            if t.returncode == 0 and len(phases) == 5 and trace.exists():
                row["phases"] = analyse(trace, exe, phases)
            else:
                row["errors"] = [l for l in (t.stdout + t.stderr).splitlines() if "error" in l.lower()][:3]
            out.write(json.dumps(row) + "\n"); out.flush()
            p = row.get("phases", {})
            print(app, r, t.returncode, {k: (v["frames"], v["hitches"], round(v["hitch_ms"], 1)) for k, v in p.items()}, row.get("errors", ""), flush=True)
            shutil.rmtree(work, ignore_errors=True)
            run("xcrun", "devicectl", "device", "uninstall", "app", "--device", a.device, bundle)


if __name__ == "__main__": main()
