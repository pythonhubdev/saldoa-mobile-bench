# iOS Simulator (iPhone 17, iOS 27.3), 16 Dec 2026

| App | Build | Welcome: cold launch (ms) | Memory on Welcome (MB) | Welcome to Home: Log in (ms) | Home to Activity: tab (ms) | Home: CPU per eye tap (ms) | Activity: CPU per chip tap (ms) | Activity: CPU per fling (ms) | Memory after Activity scrolling (MB) | Rounds |
|---|---|---|---|---|---|---|---|---|---|---|
| Whisker | release | 217 | 14 | 288 | 235 | 44.2 | 82.0 | 335 | 64 | 5 |
| NSH (Rust) | release | 259 | 16 | 277 | 211 | 28.1 | 41.6 | 213 | 35 | 5 |
| RN + Loom | release | 266 | 18 | 291 | 271 | 75.6 | 70.7 | 411 | 67 | 5 |
| NitroUI | release | 280 | 24 | 320 | 278 | 31.3 | 85.5 | 406 | 70 | 5 |
| NSH (TS) | release | 282 | 22 | 273 | 215 | 27.9 | 49.4 | 216 | 38 | 5 |
| React Native | release | 292 | 20 | 293 | 253 | 50.8 | 47.4 | 461 | 66 | 5 |
| Flutter | debug | 557 | 75 | 358 | 247 | 41.2 | 48.4 | 261 | 125 | 5 |
| One | release | 918 | 36 | 303 | 225 | 24.2 | 38.6 | 293 | 96 | 5 |

Notes:
- Flutter is a debug (JIT) build: Flutter cannot build release or profile for the Simulator. Its row is not comparable.
- Exact is missing: its CLI could not build this app for the Simulator (see README).
- DartNative is missing: it can only build debug for the Simulator, and that build stops drawing after its first frame
  (taps reach the app, which logs the Home marker, but the screen stays on Welcome). Its 5 rounds are kept in
  `raw/excluded/sim1-dartnative.jsonl` and not reported.
- One's launch is timed from its stdout (the only place its release build writes markers on iOS), not the unified
  log. Spot check: about 1,000 ms from the launch command to the marker line, consistent with the 918 ms median;
  but it takes a different path from every other app, so confirm it on the iPhone before relying on it.
- Screen changes include XCTest's tap dispatch (a few hundred ms, the same for every app): compare differences only.
