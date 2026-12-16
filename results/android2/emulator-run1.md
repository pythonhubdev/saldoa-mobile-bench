# Android emulator, run 1 of 2 (5 apps, 6 rounds)

| App | Tap latency P50 / P95 / P99 (ms) | Round spread of P50 | Input to frame queued P50 / P95 | Log in to Home | Tab to Activity | Fling frame interval P50 / P95 / P99 | Fling frames missed | Drag frames missed | Cold launch | PSS Home / scrolled (MB) | Rounds |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Flutter | 31.8 / 39.1 / 43.8 | 31.0 to 32.6 | 19.3 / 26.5 | 45 ms | 48 ms | 16.6 / 19.8 / 22.2 | 0.1% (0.0 per fling) | 0.3% | 180 ms | 67 / 80 | 6 |
| RN + Loom | 31.6 / 39.4 / 44.6 | 31.3 to 32.4 | 17.0 / 24.5 | 64 ms | 62 ms | 16.6 / 19.1 / 21.5 | 0.1% (0.1 per fling) | 0.0% | 102 ms | 66 / 96 | 6 |
| NitroUI | 34.5 / 50.3 / 52.6 | 33.3 to 36.1 | 20.6 / 36.3 | 56 ms | 49 ms | 16.6 / 18.8 / 21.1 | 0.0% (0.0 per fling) | 0.1% | 133 ms | 64 / 102 | 6 |
| React Native | 45.8 / 53.4 / 55.2 | 44.3 to 46.5 | 31.9 / 39.5 | 63 ms | 79 ms | 16.6 / 19.4 / 21.6 | 0.1% (0.1 per fling) | 0.1% | 132 ms | 54 / 109 | 6 |
| One | 31.0 / 63.2 / 70.6 | 29.6 to 33.0 | 21.7 / 49.9 | 63 ms | 51 ms | 16.6 / 19.4 / 21.2 | 0.2% (0.2 per fling) | 0.0% | 127 ms | 157 / 206 | 6 |
