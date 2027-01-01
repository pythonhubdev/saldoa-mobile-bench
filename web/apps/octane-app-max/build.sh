#!/bin/bash
# Builds ../../builds/octane-app-max (static files). First: bun install
set -eo pipefail; cd "$(dirname "$0")"
rm -rf ./dist; bunx vp build; node prerender.mjs
mkdir -p ../../builds/octane-app-max; rsync -a --delete dist/client/ ../../builds/octane-app-max/
