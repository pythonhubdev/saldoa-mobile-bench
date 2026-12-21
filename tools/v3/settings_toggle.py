#!/usr/bin/env python3
"""Turns a switch in a Settings screen on or off through the gesture helper (adb cannot write settings on HyperOS).
    tools/v3/settings_toggle.py ACTION "Pointer location" on|off
Finds the row by its title with `uiautomator dump`, scrolling down as needed, and taps the row's switch."""
import re, subprocess, sys, time, os
ADB = [os.path.expanduser("~/Library/Android/sdk/platform-tools/adb"), "-s", os.environ.get("SERIAL", "a1a0b6a7")]
DEV = os.path.join(os.path.dirname(__file__), "dev.sh")
action, title, want = sys.argv[1], sys.argv[2], sys.argv[3] == "on"
LOCK = "/tmp/saldoa-devlock"
if not os.environ.get("DEVLOCK_HELD"):
    while True:
        try: os.mkdir(LOCK); break
        except FileExistsError: time.sleep(2)
    import atexit; atexit.register(lambda: os.rmdir(LOCK))
    os.environ["DEVLOCK_HELD"] = "1"


def dump():
    subprocess.run(ADB + ["shell", "uiautomator dump /sdcard/ui.xml"], capture_output=True)
    return subprocess.run(ADB + ["exec-out", "cat /sdcard/ui.xml"], capture_output=True, text=True).stdout


def bounds(b): return [int(x) for x in re.findall(r"\d+", b)]


subprocess.run(ADB + ["shell", f"am start -f 0x10008000 -a {action}"], capture_output=True); time.sleep(2.5)
for _ in range(25):
    xml = dump()
    nodes = re.findall(r"<node [^>]*>", xml)
    hit = next((n for n in nodes if f'text="{title}"' in n), None)
    if hit:
        ty = bounds(re.search(r'bounds="([^"]+)"', hit).group(1))
        cy = (ty[1] + ty[3]) // 2
        # the switch on the same row: a checkable node whose vertical span covers the title
        sw = [n for n in nodes if 'checkable="true"' in n and (b := bounds(re.search(r'bounds="([^"]+)"', n).group(1)))[1] - 60 <= cy <= b[3] + 60]
        if not sw: sys.exit(f"no switch next to {title}")
        b = bounds(re.search(r'bounds="([^"]+)"', sw[0]).group(1))
        on = 'checked="true"' in sw[0]
        if on != want:
            subprocess.run([DEV, "gesture", f"tap {(b[0]+b[2])//2} {(b[1]+b[3])//2};sleep 800"], check=True)
            time.sleep(1)
            again = [n for n in re.findall(r"<node [^>]*>", dump()) if 'checkable="true"' in n and abs(bounds(re.search(r'bounds="([^"]+)"', n).group(1))[1] - b[1]) < 5]
            on = bool(again) and 'checked="true"' in again[0]
        print(f"{title}: {'on' if on else 'off'}"); sys.exit(0 if on == want else 1)
    subprocess.run([DEV, "gesture", "swipe 540 1900 540 1000 1200;sleep 500"], check=True)
sys.exit(f"{title} not found")
