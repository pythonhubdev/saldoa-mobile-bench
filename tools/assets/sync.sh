#!/bin/sh
# Copies the shared assets (SPEC2.md, Assets) into one app's folders: tools/assets/sync.sh <app> <dir>...
# Each <dir> gets fonts/*.ttf and logo-half.mesh.
B=$(cd "$(dirname "$0")/../.." && pwd)
shift
for d in "$@"; do mkdir -p "$d/fonts"; cp "$B"/assets/fonts/*.ttf "$d/fonts/"; cp "$B/assets/logo-half.mesh" "$d/"; done
