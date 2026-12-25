#!/usr/bin/env python3
"""Package versions per JavaScript app: what the Android run used (npm lock files at git ref origin/v3) and what the
iOS run uses (bun.lock in the working tree). Prints a Markdown table of every direct dependency, plus the Babel that
Metro itself compiles with (its own nested @babel/core).

    python3 tools/v3/versions3.py > results/v3/VERSIONS-js.md
    python3 tools/v3/versions3.py v3-ios "v3 runs (22 Dec)" "weekend (26 Dec)"   # any git ref against the working tree
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
APPS = {"reactnative": "apps/reactnative", "loom": "apps/loom", "lynx": "apps/lynx/js", "nitroui": "apps/nitroui"}


def git_show(ref, path):
    r = subprocess.run(["git", "show", f"{ref}:{path}"], cwd=ROOT, capture_output=True, text=True)
    return r.stdout if r.returncode == 0 else None


def npm_lock(text):
    j = json.loads(text); pk = j.get("packages", {})
    return {k[len("node_modules/"):]: v.get("version") for k, v in pk.items() if k.startswith("node_modules/") and "/node_modules/" not in k[13:]}


def bun_lock(text):
    text = re.sub(r",(\s*[}\]])", r"\1", text)  # bun.lock is JSONC with trailing commas
    j = json.loads(text)
    return {k: v[0].rsplit("@", 1)[1] for k, v in j["packages"].items() if "/" not in k.replace("@", "", 1).split("/", 1)[-1] or k.startswith("@") and k.count("/") == 1}


def main():
    ref, a_label, b_label = (sys.argv[1:4] + ["origin/v3", "Android run (20–21 Dec)", "iOS run"][len(sys.argv) - 1:])[:3]
    print(f"| App | Package | {a_label} | {b_label} |\n| - | - | - | - |")
    for app, d in APPS.items():
        pj = json.loads((ROOT / d / "package.json").read_text())
        direct = sorted({**pj.get("dependencies", {}), **pj.get("devDependencies", {})})
        old_pj = json.loads(git_show(ref, f"{d}/package.json") or "{}")
        direct = sorted(set(direct) | set(old_pj.get("dependencies", {})) | set(old_pj.get("devDependencies", {})))
        lock = git_show(ref, f"{d}/package-lock.json")
        old = npm_lock(lock) if lock else bun_lock(git_show(ref, f"{d}/bun.lock") or '{"packages":{}}')
        new = bun_lock((ROOT / d / "bun.lock").read_text())
        for p in direct:
            a, b = old.get(p, "—"), new.get(p, "—")
            print(f"| {app} | {p} | {a} | {b}{' (changed)' if a != b else ''} |")
        nested = ROOT / d / "node_modules/metro-babel-transformer/node_modules/@babel/core/package.json"
        if nested.exists():
            print(f"| {app} | @babel/core used by Metro (nested) | 7.x | {json.loads(nested.read_text())['version']} |")


if __name__ == "__main__": main()
