# Mi 11X Pro, Android 14, 120 Hz (run 2)

| App | Welcome: cold launch | Welcome to Home: Log in | Home: eye tap P50 / P95 / P99 (ms) | Home to Activity: tab | Activity: filter chip tap P50 / P95 / P99 (ms) | Activity: fling frame interval P50 / P95 / P99 (ms) | Activity: fling frames missed | Activity: drag frames missed | Both taps: input to frame queued P50 / P95 | Memory on Home / after Activity scrolling (MB PSS) | Rounds |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Flutter | 258 ms | 84 ms | 50.5 / 56.7 / 59.2 | 111 ms | 74.7 / 94.9 / 96.6 | 8.3 / 8.3 / 8.3 | 0.1% (0.2 per fling) | 0.2% | 39.4 / 73.9 | 117 / 144 | 6 |
| RN + Loom | 201 ms | 127 ms | 51.1 / 62.8 / 65.2 | 154 ms | 63.6 / 98.1 / 106.8 | 8.3 / 8.3 / 8.3 | 0.0% (0.1 per fling) | 1.5% | 38.8 / 77.8 | 107 / 160 | 6 |
| NSH (Rust) | 186 ms | 137 ms | 61.2 / 74.1 / 76.9 | 159 ms | 71.0 / 101.3 / 110.5 | 8.3 / 8.3 / 8.3 | 0.0% (0.0 per fling) | 2.2% | 49.2 / 77.5 | 86 / 125 | 6 |
| NSH (TS) | 278 ms | 139 ms | 61.3 / 74.5 / 76.0 | 156 ms | 90.2 / 113.0 / 121.9 | 8.3 / 8.3 / 8.3 | 0.0% (0.0 per fling) | 2.0% | 52.5 / 90.7 | 108 / 158 | 6 |
| React Native | 251 ms | 150 ms | 71.2 / 84.0 / 90.8 | 161 ms | 92.8 / 117.0 / 123.4 | 8.3 / 8.3 / 8.3 | 0.0% (0.1 per fling) | 1.9% | 59.6 / 96.4 | 101 / 211 | 6 |
| DartNative (profile) | 427 ms | 226 ms | 63.5 / 81.8 / 87.2 | 239 ms | 98.4 / 121.4 / 135.5 | 8.3 / 8.3 / 8.4 | 0.4% (1.0 per fling) | 1.8% | 63.5 / 99.1 | 127 / 180 | 6 |
| NitroUI | 233 ms | 136 ms | 54.9 / 61.6 / 63.9 | 154 ms | 98.5 / 125.7 / 131.6 | 8.3 / 8.3 / 8.4 | 0.3% (0.8 per fling) | 1.5% | 47.0 / 105.6 | 117 / 194 | 6 |
| One | 266 ms | 107 ms | 61.4 / 69.6 / 73.9 | 127 ms | 67.1 / 140.8 / 150.8 | 8.3 / 8.3 / 8.4 | 0.5% (1.5 per fling) | 0.4% | 45.0 / 115.1 | 211 / 422 | 6 |
| Whisker | 182 ms | 174 ms | 67.5 / 80.3 / 82.9 | 217 ms | 124.1 / 162.3 / 168.0 | 8.3 / 8.3 / 16.5 | 5.9% (9.8 per fling) | 0.0% | 56.8 / 143.9 | 95 / 156 | 6 |
