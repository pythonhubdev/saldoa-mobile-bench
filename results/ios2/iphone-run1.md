# iPhone 15 Pro Max, iOS 27.3

| App | Welcome: cold launch (ms) | Home: CPU per eye tap (ms) | Activity: CPU per chip tap (ms) | Activity: CPU per fling (ms) | Activity: chip hitch time (ms/s) | Activity: fling hitch time (ms/s) | Memory on Home / after Activity flings (MB) | Peak memory (MB) | Rounds |
|---|---|---|---|---|---|---|---|---|---|
| Flutter | 211 | 34.3 | 35.9 | 696 | 0.0 | 0.0 | 125 / 173 | 207 | 3 |
| NSH (Rust) | 208 | 54.6 | 83.9 | 304 | 0.0 | 0.0 | 21 / 29 | 31 | 3 |
| One | 125 | 54.5 | 92.3 | 477 | 15.0 | 3.5 | 52 / 77 | 88 | 3 |
| NSH (TS) | 214 | 55.4 | 102.2 | 322 | 0.0 | 0.2 | 28 / 35 | 37 | 3 |
| React Native | 203 | 88.6 | 104.6 | 749 | 0.0 | 0.0 | 32 / 77 | 79 | 3 |
| DartNative (profile) | 165 | 108.8 | 132.2 | 612 | 3.1 | 1.2 | 34 / 44 | 55 | 3 |
| RN + Loom | 201 | 120.9 | 132.5 | 641 | 1.4 | 0.0 | 30 / 59 | 64 | 3 |
| NitroUI | 213 | 58.4 | 152.9 | 594 | 0.0 | 68.4 | 33 / 54 | 64 | 3 |
| Whisker | 233 | 84.2 | 189.4 | 469 | 11.8 | 7.1 | 25 / 68 | 100 | 3 |
