#!/bin/sh
# Flutter max: Flutter's documented web guidance (docs.flutter.dev/deployment/web, docs.flutter.dev/to/wasm).
# Wasm (skwasm, JS fallback), self-hosted engine, content-hashed files, inlined bootstrap, preloads, subset fonts.
set -e
cd "$(dirname "$0")"
flutter build web --wasm --release --no-web-resources-cdn --web-content-hash
cd build/web
p() { ls $1 2>/dev/null | head -1; }
MJS=$(p 'main.dart.*.mjs'); WASM=$(p 'main.dart.*.wasm')
GR=$(p 'assets/assets/fonts/Geist-Regular.*.ttf'); GM=$(p 'assets/assets/fonts/Geist-Medium.*.ttf')
L="<link rel=\"modulepreload\" href=\"$MJS\">"
L="$L<link rel=\"preload\" href=\"$WASM\" as=\"fetch\" crossorigin>"
L="$L<link rel=\"modulepreload\" href=\"canvaskit/skwasm.js\">"
L="$L<link rel=\"preload\" href=\"canvaskit/skwasm.wasm\" as=\"fetch\" crossorigin>"
L="$L<link rel=\"preload\" href=\"$GR\" as=\"fetch\" crossorigin>"
L="$L<link rel=\"preload\" href=\"$GM\" as=\"fetch\" crossorigin>"
sed -i '' "s#<!--PRELOADS-->#$L#" index.html
grep -c 'rel="preload"\|modulepreload' index.html
