# Saldoa benchmark app: NSH max (TypeScript, web)

`../nsh` with the same screens and NSH 0.12.0, set up for the smallest first visit. Build: `./build.sh` → `builds/nsh-max`.

- **Fonts**: the other max builds' subset fonts (as TTF, which NSH reads without loading its WOFF decoder).
- **Screens as a chunk**: `App.tsx` holds Welcome; `Screens.tsx` holds Home and Activity, the four fonts only they use, and
  the text field. NSH downloads every font the entry imports before its first frame, so a chunk is how it loads only the
  fonts on screen, as browsers do for the other builds. The chunk downloads right after Welcome's first frame.
- **Start-up scripts preloaded** (`preload.py`): NSH asks for about ten small scripts one after another once its wasm is in.
  `modulepreload` links fetch them beside the wasm. This needs normal caching headers (see results/web/README.md).
- Tried and dropped: `wasm-opt -Oz` (raw 17% smaller, but 5% larger after brotli) and no `keyExtractor` (no change).
