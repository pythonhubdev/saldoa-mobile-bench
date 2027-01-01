#!/bin/sh
# NSH max, web: type check, package, preload the start-up scripts, copy to builds/nsh-max.
set -e
cd "$(dirname "$0")"
NSH=${NSH:-../../../mobile/.toolchains/nsh-0.12.0/bin/nsh}
"$NSH" check .
"$NSH" package . --target web --out .nsh/out-max
python3 preload.py ".nsh/out-max/Saldoa NSH"
mkdir -p ../../builds/nsh-max
rsync -a --delete ".nsh/out-max/Saldoa NSH/" ../../builds/nsh-max/
