# Android emulator, run 2 (6 apps, 6 rounds)

| App | Welcome: cold launch | Welcome to Home: Log in | Home: eye tap P50 / P95 / P99 (ms) | Home to Activity: tab | Activity: filter chip tap P50 / P95 / P99 (ms) | Activity: fling frame interval P50 / P95 / P99 (ms) | Activity: fling frames missed | Activity: drag frames missed | Both taps: input to frame queued P50 / P95 | Memory on Home / after Activity scrolling (MB PSS) | Rounds |
|---|---|---|---|---|---|---|---|---|---|---|---|
| RN + Loom | 94 ms | 63 ms | 30.2 / 37.2 / 38.6 | 63 ms | 31.8 / 42.7 / 47.1 | 16.7 / 19.2 / 21.5 | 0.0% (0.0 per fling) | 0.0% | 16.2 / 24.6 | 66 / 97 | 6 |
| Flutter | 180 ms | 58 ms | 30.4 / 38.4 / 57.7 | 41 ms | 32.4 / 53.6 / 99.1 | 16.6 / 19.4 / 22.0 | 0.0% (0.0 per fling) | 0.2% | 18.2 / 31.3 | 67 / 80 | 6 |
| NitroUI | 124 ms | 58 ms | 30.4 / 38.2 / 39.6 | 52 ms | 38.6 / 49.6 / 54.1 | 16.7 / 18.5 / 21.4 | 0.0% (0.0 per fling) | 0.2% | 20.5 / 36.0 | 64 / 102 | 6 |
| React Native | 140 ms | 61 ms | 45.5 / 52.8 / 55.2 | 82 ms | 45.2 / 53.0 / 57.3 | 16.7 / 19.3 / 21.7 | 0.0% (0.0 per fling) | 0.0% | 31.4 / 38.6 | 54 / 109 | 6 |
| NSH (TS) | 140 ms | 58 ms | 31.8 / 39.1 / 42.8 | 65 ms | 42.5 / 60.5 / 89.2 | 16.7 / 18.8 / 21.1 | 0.1% (0.1 per fling) | 0.0% | 22.0 / 39.2 | 60 / 75 | 6 |
| One | 119 ms | 62 ms | 29.3 / 35.8 / 37.3 | 50 ms | 33.7 / 65.9 / 70.8 | 16.7 / 19.9 / 33.3 | 2.4% (2.2 per fling) | 0.0% | 20.8 / 49.8 | 157 / 208 | 6 |
