# Mi 11X Pro (Snapdragon 870, Android 14, 120 Hz): 9 frameworks, 6 rounds (16 Dec 2026)

| App | Welcome: cold launch | Welcome to Home: Log in | Home: eye tap P50 / P95 / P99 (ms) | Home to Activity: tab | Activity: filter chip tap P50 / P95 / P99 (ms) | Activity: fling frame interval P50 / P95 / P99 (ms) | Activity: fling frames missed | Activity: drag frames missed | Both taps: input to frame queued P50 / P95 | Memory on Home / after Activity scrolling (MB PSS) | Rounds |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Flutter | 242 ms | 98 ms | 50.3 / 56.8 / 60.0 | 116 ms | 74.6 / 90.8 / 97.5 | 8.3 / 8.3 / 8.4 | 0.1% (0.2 per fling) | 0.3% | 41.2 / 73.0 | 121 / 150 | 6 |
| RN + Loom | 196 ms | 143 ms | 53.1 / 63.6 / 64.5 | 177 ms | 78.2 / 103.6 / 113.0 | 8.3 / 8.3 / 8.3 | 0.1% (0.2 per fling) | 1.5% | 40.6 / 80.7 | 108 / 162 | 6 |
| NSH (Rust) | 181 ms | 174 ms | 59.8 / 72.6 / 74.8 | 176 ms | 81.5 / 104.6 / 125.6 | 8.3 / 8.3 / 8.3 | 0.0% (0.0 per fling) | 2.2% | 51.1 / 86.0 | 83 / 125 | 6 |
| React Native | 240 ms | 177 ms | 71.4 / 85.6 / 92.5 | 181 ms | 94.9 / 117.1 / 132.0 | 8.3 / 8.3 / 8.4 | 0.0% (0.1 per fling) | 1.9% | 61.4 / 96.3 | 101 / 213 | 6 |
| NSH (TS) | 259 ms | 165 ms | 59.7 / 74.0 / 78.4 | 173 ms | 100.6 / 138.6 / 146.4 | 8.3 / 8.3 / 8.3 | 0.0% (0.0 per fling) | 2.4% | 53.4 / 107.8 | 101 / 151 | 6 |
| DartNative (profile) | 441 ms | 362 ms | 73.0 / 85.5 / 87.8 | 287 ms | 110.0 / 156.4 / 168.3 | 8.3 / 8.3 / 8.4 | 0.4% (1.2 per fling) | 1.1% | 66.2 / 129.2 | 127 / 176 | 6 |
| NitroUI | 232 ms | 178 ms | 54.6 / 62.3 / 63.7 | 174 ms | 116.2 / 159.6 / 170.8 | 8.3 / 8.3 / 8.3 | 0.3% (0.7 per fling) | 1.2% | 45.7 / 137.8 | 111 / 193 | 6 |
| One | 260 ms | 143 ms | 60.8 / 70.6 / 71.6 | 134 ms | 70.4 / 170.9 / 175.4 | 8.3 / 8.3 / 16.5 | 1.6% (4.5 per fling) | 0.3% | 46.7 / 145.7 | 210 / 425 | 6 |
| Whisker | 179 ms | 238 ms | 66.7 / 86.2 / 91.7 | 272 ms | 111.9 / 211.4 / 221.1 | 8.3 / 16.5 / 24.8 | 10.2% (17.3 per fling) | 0.5% | 53.9 / 190.5 | 95 / 145 | 6 |
