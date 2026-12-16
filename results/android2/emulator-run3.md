# Android emulator: 10 frameworks, 6 rounds (16 Dec 2026)

| App | Welcome: cold launch | Welcome to Home: Log in | Home: eye tap P50 / P95 / P99 (ms) | Home to Activity: tab | Activity: filter chip tap P50 / P95 / P99 (ms) | Activity: fling frame interval P50 / P95 / P99 (ms) | Activity: fling frames missed | Activity: drag frames missed | Both taps: input to frame queued P50 / P95 | Memory on Home / after Activity scrolling (MB PSS) | Rounds |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exact | 132 ms | 27 ms | 29.5 / 36.7 / 39.4 | 32 ms | 27.2 / 35.6 / 37.4 | 16.7 / 19.2 / 31.0 | 1.2% (1.1 per fling) | 2.5% | 13.3 / 21.2 | 38 / 52 | 6 |
| Flutter | 169 ms | 45 ms | 31.3 / 38.2 / 38.8 | 48 ms | 30.6 / 39.5 / 43.2 | 16.7 / 19.8 / 22.0 | 0.0% (0.0 per fling) | 0.2% | 18.4 / 27.4 | 67 / 80 | 6 |
| RN + Loom | 92 ms | 61 ms | 30.8 / 38.0 / 39.2 | 64 ms | 32.3 / 42.5 / 47.0 | 16.6 / 19.3 / 21.7 | 0.2% (0.2 per fling) | 0.0% | 17.1 / 25.0 | 66 / 95 | 6 |
| NSH (Rust) | 80 ms | 62 ms | 32.0 / 38.9 / 41.0 | 61 ms | 36.6 / 43.9 / 46.2 | 16.6 / 18.9 / 21.2 | 0.0% (0.0 per fling) | 0.0% | 20.2 / 29.1 | 40 / 62 | 6 |
| DartNative (profile) | 262 ms | 110 ms | 31.3 / 38.5 / 40.6 | 111 ms | 37.5 / 51.4 / 55.4 | 16.7 / 18.1 / 19.3 | 0.0% (0.0 per fling) | 0.2% | 21.5 / 36.7 | 79 / 107 | 6 |
| NitroUI | 134 ms | 57 ms | 30.4 / 38.6 / 39.3 | 54 ms | 39.5 / 51.8 / 58.5 | 16.6 / 18.9 / 21.4 | 0.0% (0.0 per fling) | 0.1% | 20.8 / 36.3 | 64 / 102 | 6 |
| NSH (TS) | 137 ms | 61 ms | 32.5 / 39.1 / 40.3 | 64 ms | 41.8 / 54.2 / 56.7 | 16.6 / 19.0 / 21.1 | 0.0% (0.0 per fling) | 0.0% | 22.7 / 38.5 | 60 / 75 | 6 |
| React Native | 139 ms | 65 ms | 46.1 / 53.6 / 54.5 | 75 ms | 45.7 / 53.0 / 54.2 | 16.7 / 19.3 / 21.7 | 0.0% (0.0 per fling) | 0.0% | 31.8 / 40.3 | 53 / 109 | 6 |
| Whisker | 75 ms | 59 ms | 29.5 / 37.5 / 38.0 | 81 ms | 46.8 / 63.5 / 68.6 | 16.7 / 19.1 / 21.3 | 0.1% (0.1 per fling) | 0.0% | 25.1 / 49.7 | 51 / 81 | 6 |
| One | 119 ms | 62 ms | 29.3 / 37.0 / 38.2 | 47 ms | 32.0 / 68.8 / 74.0 | 16.7 / 18.9 / 20.9 | 0.0% (0.0 per fling) | 0.0% | 22.1 / 54.2 | 157 / 204 | 6 |
