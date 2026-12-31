# v3 versions

## Android run 6, iPhone run 2 and web run 8 (checked 31 December 2026)

Checked with `bun info`, `bun outdated`, GitHub releases and branch heads, crates.io and each framework's own tool.
Changed in bold; the rest is as in run 5 below. New tools are in this clone's `.toolchains`, not in the home folder.

| Piece | Run 5 | This run |
| - | - | - |
| One | 3.26.1 | **3.30.2** (3.26.1 kept as `.toolchains/one/bin/one-3.26.1`) |
| NSH (TS and Rust) | 0.11.1 (9b9260c) | **0.12.0** (7b4d3a7), CLI in `.toolchains/nsh-0.12.0`; Rust app: nsh-core and nsh-macros 0.12.0 |
| Rune | dev fe9b5cfd5409 | **dev 61abf8ebde4b** (31 Dec, head of `dev`; 1,043 commits), CLI from the same commit in `.toolchains/rune` |
| react-native-loom | main 9dd40472485a | **main f335db27e941** (4 commits; still 0.89.0-rc.4), `vendor/react-native-loom-f335db27.tgz` |
| tsrs (type checks only) | 7.1.0 | **7.1.1** |
| Flutter, DartNative, Whisker, React Native, Legend List, Lynx SDK, NitroUI, bun | 3.50.4, 1.17.0, 0.19.7, 0.89.1, 3.10.0, 4.3.0, 0.8.0, 1.5.0 | unchanged (latest; NitroUI still pins React 19.3.0) |

All 11 mobile apps are new builds, including the unchanged ones: run 5's files no longer exist.

## Android run 5 (checked 26 December 2026, 18:15 IST)

Every framework was checked again for a newer release before run 5 (`bun info`, `bun outdated`, GitHub releases and
branch heads, crates.io, `flutter pub outdated`, `dn upgrade`). Changed (bold); every other piece is as in the weekend
run below.

| Piece | Run 4 (26 Dec, morning) | Run 5 |
| - | - | - |
| One | 3.25.1 | **3.26.1** (3.26.0 and 3.26.1 released 26 Dec; `one upgrade --to 3.26.1`, 3.25.1 kept as `.toolchains/one/bin/one-3.25.1`) |
| NSH (TS and Rust) | 0.11.0 (02c8f4f) | **0.11.1** (9b9260c), CLI in `~/.nsh-0.11.1`; Rust app: nsh-core and nsh-macros 0.11.1 (lock also moved read-fonts 0.41.0 → 0.47.0 and skrifa 0.44.0 → 0.50.0, which nsh-core 0.11.1 pulls in) |
| react-native-loom | main 0d81600433c6 | **main 9dd40472485a** (26 Dec; still 0.89.0-rc.4), `vendor/react-native-loom-9dd40472.tgz` |
| Flutter | 3.50.4 | 3.50.4 (latest stable) |
| DartNative | 1.17.0 | 1.17.0 (latest release) |
| Whisker | 0.19.7 | 0.19.7 (latest on crates.io) |
| Rune | dev fe9b5cfd5409 | dev fe9b5cfd5409 (head of `dev`) |
| Lynx | SDK 4.3.0, @lynx-js/react 0.130.2, rspeedy 0.19.6 | unchanged (latest) |
| NitroUI | 0.8.0, React 19.3.0 pin | unchanged (latest; 0.8.0 still depends on exactly React 19.3.0, so the pin stays) |
| React Native, Legend List, tsrs, bun | 0.89.1, 3.10.0, 7.1.0, 1.5.0 | unchanged (latest) |

What changed in each framework, with sources, is in each changed app's README ("Run 5 update").

## Weekend run (updated 26 December 2026)

Every framework was moved to its latest stable release (or the newest commit where it has no releases) on
26 December, for the weekend rerun on both phones. Changes are in bold. What changed in each framework and the
sources are in each app's README ("Weekend update").

| Piece | v3 runs (Android run 3, iPhone, 22-23 Dec) | Weekend run |
| - | - | - |
| Xcode / iOS SDK | 27.3 (27C47) / 27.3 | 27.3 (27C47) / 27.3 |
| bun | 1.5.0 | 1.5.0 (latest) |
| Flutter | 3.50.4 (Dart 3.14.4) | 3.50.4 (Dart 3.14.4), latest stable; `pub upgrade --major-versions` changed nothing |
| DartNative | 1.16.0 (framework 5239da69b2a), release | **1.17.0** (framework abec7afb1aa, Dart 3.14.4), release |
| One | 3.19.0 | **3.25.1** (3.24.0 on 26 Dec 03:00; 3.25.1 on 26 Dec 10:00, before run 4) |
| NSH (TS and Rust) | 0.10.1 (b799cb0) | **0.11.0** (02c8f4f); Rust app: nsh-core 0.11.0, taffy 0.17.0 |
| Whisker | 0.19.7 (crate; CLI 0.19.4) | 0.19.7 crate and CLI (`~/.whisker-0.19.7`, the CLI the builds call; latest release, 20 Dec) |
| React Native (RN, RN + Loom) | 0.89.1, Hermes | 0.89.1, Hermes (latest stable) |
| Legend List | 3.10.0 | 3.10.0 (latest; 4.0.0 only as `next`) |
| react-native-loom | main 417e09f5 (0.89.0-rc.4) | **main 0d81600433c6** (25 Dec; 0.89.0-rc.4) |
| Rune | dev f0dd562007ad | **dev fe9b5cfd5409** (23 Dec) |
| Lynx | SDK 4.3.0, @lynx-js/react 0.130.1, rspeedy 0.19.5 | SDK 4.3.0 (latest), **@lynx-js/react 0.130.2, rspeedy 0.19.6, react-rsbuild-plugin 0.22.10** (26 Dec, before run 4) |
| NitroUI | 0.7.0, React 19.3.0 pin | **0.8.0**, React 19.3.0 pin kept (0.8.0's packages depend on exactly 19.3.0) |
| tsrs | 7.1.0 | 7.1.0 |

Not a version change, but it changes every app except Whisker: the icon font's side bearings were fixed
(`docs/icons-26dec.md`), so icons sit where the design puts them. RN and RN + Loom on iPhone now bundle their fonts
from the Xcode project instead of having them copied into the built app.

### JavaScript packages (direct dependencies, from the lock files)

| App | Package | v3 runs (22 Dec) | weekend (26 Dec) |
| - | - | - | - |
| reactnative | @babel/core | 8.1.9 | 8.1.9 |
| reactnative | @babel/preset-env | 8.1.5 | 8.1.5 |
| reactnative | @babel/runtime | 8.1.8 | 8.1.8 |
| reactnative | @legendapp/list | 3.10.0 | 3.10.0 |
| reactnative | @react-native-community/cli | 21.1.2 | 21.1.2 |
| reactnative | @react-native/babel-preset | 0.89.1 | 0.89.1 |
| reactnative | @react-native/community-cli-plugin | 0.89.1 | 0.89.1 |
| reactnative | @react-native/metro-config | 0.89.1 | 0.89.1 |
| reactnative | @react-native/typescript-config | 0.89.1 | 0.89.1 |
| reactnative | @types/react | 19.3.4 | 19.3.4 |
| reactnative | babel-plugin-react-compiler | 1.0.0 | 1.0.0 |
| reactnative | babel-plugin-transform-remove-console | 6.9.4 | 6.9.4 |
| reactnative | react | 19.3.1 | 19.3.1 |
| reactnative | react-native | 0.89.1 | 0.89.1 |
| reactnative | react-native-safe-area-context | 5.11.1 | 5.11.1 |
| reactnative | tsrs | 7.1.0 | 7.1.0 |
| reactnative | @babel/core used by Metro (nested) | 7.x | 7.29.21 |
| loom | @babel/core | 8.1.9 | 8.1.9 |
| loom | @babel/preset-env | 8.1.5 | 8.1.5 |
| loom | @babel/runtime | 8.1.8 | 8.1.8 |
| loom | @legendapp/list | 3.10.0 | 3.10.0 |
| loom | @react-native-community/cli | 21.1.2 | 21.1.2 |
| loom | @react-native/babel-preset | 0.89.1 | 0.89.1 |
| loom | @react-native/community-cli-plugin | 0.89.1 | 0.89.1 |
| loom | @react-native/metro-config | 0.89.1 | 0.89.1 |
| loom | @react-native/typescript-config | 0.89.1 | 0.89.1 |
| loom | @types/react | 19.3.4 | 19.3.4 |
| loom | babel-plugin-react-compiler | 1.0.0 | 1.0.0 |
| loom | babel-plugin-transform-remove-console | 6.9.4 | 6.9.4 |
| loom | react | 19.3.1 | 19.3.1 |
| loom | react-native | 0.89.1 | 0.89.1 |
| loom | react-native-loom | vendor/react-native-loom-417e09f5.tgz | vendor/react-native-loom-0d816004.tgz (changed) |
| loom | react-native-safe-area-context | 5.11.1 | 5.11.1 |
| loom | tsrs | 7.1.0 | 7.1.0 |
| loom | @babel/core used by Metro (nested) | 7.x | 7.29.21 |
| lynx | @lynx-js/react | 0.130.1 | 0.130.2 (changed) |
| lynx | @lynx-js/react-rsbuild-plugin | 0.22.9 | 0.22.10 (changed) |
| lynx | @lynx-js/rspeedy | 0.19.5 | 0.19.6 (changed) |
| lynx | @lynx-js/types | 4.5.0 | 4.5.0 |
| lynx | tsrs | 7.1.0 | 7.1.0 |
| nitroui | @types/react | 19.3.4 | 19.3.4 |
| nitroui | nitro-links | 0.7.0 | 0.8.0 (changed) |
| nitroui | nitro-ui-cli | 0.7.0 | 0.8.0 (changed) |
| nitroui | nitro-ui-core | 0.7.0 | 0.8.0 (changed) |
| nitroui | nitro-ui-glass | 0.7.0 | 0.8.0 (changed) |
| nitroui | nitro-ui-navigation | 0.7.0 | 0.8.0 (changed) |
| nitroui | nitro-ui-renderer | 0.7.0 | 0.8.0 (changed) |
| nitroui | react | 19.3.0 | 19.3.0 |
| nitroui | tsrs | 7.1.0 | 7.1.0 |

React Native's top-level lock entries changed only in transitive packages (Babel helpers, browserslist data).

---

# Earlier: v3 versions, Android runs 1–2 (20–21 Dec), Android run 3 and iPhone run (22 Dec)

Android run 3 and the iPhone run use the same versions. Between Android run 2 and run 3 the JavaScript tooling was
updated (`bun update --latest --recursive` in each app, installs with bun, type checks with tsrs instead of tsc), and
Flutter, One and Rune moved to newer releases (bold). None of these apps ships tsc output: TypeScript was only ever
type-checked. NitroUI keeps React 19.3.0: its runtime pins it, and 19.3.1 gives two copies of React and a blank screen.

## Toolchains

| Piece | Android runs 1–2 | Android run 3 and iPhone run |
| - | - | - |
| Device | Mi 11X Pro, HyperOS, Android 14 | Mi 11X Pro; iPhone 15 Pro Max, iOS 27.3 (24C65) |
| Xcode / iOS SDK | — | Xcode 27.3 (27C47), iPhoneOS SDK 27.3 |
| bun | 1.5.0 | 1.5.0 |
| Flutter | 3.50.3 (Dart 3.14.3) | **3.50.4** (Dart 3.14.4) |
| DartNative | 1.16.0 (Dart 3.14.4), release | 1.16.0 (Dart 3.14.4), release |
| One | 3.15.1 | **3.19.0** |
| NSH (TS and Rust) | 0.10.1 (b799cb0) | 0.10.1 (b799cb0) |
| Whisker | 0.19.7 (crate; CLI 0.19.4) | 0.19.7 (crate; CLI 0.19.4) |
| React Native (RN, RN + Loom) | 0.89.1, Hermes | 0.89.1, Hermes (iOS: 260318099.0.9 via CocoaPods) |
| Rune | dev f8c738f7dd25 | **dev f0dd562007ad** |
| Lynx | 4.3.0 (Android SDK) | see apps/lynx/README.md (iOS) |

Metro compiles the React Native apps with its own Babel (nested `@babel/core` 7.29.21) in every run; the top-level
Babel 8 below is a dev dependency only.

## JavaScript packages (direct dependencies, from the lock files)

| App | Package | Android runs 1–2 | Android run 3 and iPhone run |
| - | - | - | - |
| reactnative | @babel/core | 7.29.20 | 8.1.9 (changed) |
| reactnative | @babel/preset-env | 7.29.20 | 8.1.5 (changed) |
| reactnative | @babel/runtime | 7.29.20 | 8.1.8 (changed) |
| reactnative | @legendapp/list | 3.10.0 | 3.10.0 |
| reactnative | @react-native-community/cli | 21.1.2 | 21.1.2 |
| reactnative | @react-native/babel-preset | 0.89.1 | 0.89.1 |
| reactnative | @react-native/community-cli-plugin | 0.89.1 | 0.89.1 |
| reactnative | @react-native/metro-config | 0.89.1 | 0.89.1 |
| reactnative | @react-native/typescript-config | 0.89.1 | 0.89.1 |
| reactnative | @types/react | 19.3.4 | 19.3.4 |
| reactnative | babel-plugin-react-compiler | 1.0.0 | 1.0.0 |
| reactnative | babel-plugin-transform-remove-console | 6.9.4 | 6.9.4 |
| reactnative | react | 19.3.1 | 19.3.1 |
| reactnative | react-native | 0.89.1 | 0.89.1 |
| reactnative | react-native-safe-area-context | 5.11.1 | 5.11.1 |
| reactnative | tsrs | — | 7.1.0 (changed) |
| reactnative | typescript | 6.0.3 | — (changed) |
| reactnative | @babel/core used by Metro (nested) | 7.x | 7.29.21 |
| loom | @babel/core | 7.29.20 | 8.1.9 (changed) |
| loom | @babel/preset-env | 7.29.20 | 8.1.5 (changed) |
| loom | @babel/runtime | 7.29.20 | 8.1.8 (changed) |
| loom | @legendapp/list | 3.10.0 | 3.10.0 |
| loom | @react-native-community/cli | 21.1.2 | 21.1.2 |
| loom | @react-native/babel-preset | 0.89.1 | 0.89.1 |
| loom | @react-native/community-cli-plugin | 0.89.1 | 0.89.1 |
| loom | @react-native/metro-config | 0.89.1 | 0.89.1 |
| loom | @react-native/typescript-config | 0.89.1 | 0.89.1 |
| loom | @types/react | 19.3.4 | 19.3.4 |
| loom | babel-plugin-react-compiler | 1.0.0 | 1.0.0 |
| loom | babel-plugin-transform-remove-console | 6.9.4 | 6.9.4 |
| loom | react | 19.3.1 | 19.3.1 |
| loom | react-native | 0.89.1 | 0.89.1 |
| loom | react-native-loom | 0.89.0-rc.4 | vendor/react-native-loom-417e09f5.tgz (changed) |
| loom | react-native-safe-area-context | 5.11.1 | 5.11.1 |
| loom | tsrs | — | 7.1.0 (changed) |
| loom | typescript | 6.0.3 | — (changed) |
| loom | @babel/core used by Metro (nested) | 7.x | 7.29.21 |
| lynx | @lynx-js/react | 0.130.1 | 0.130.1 |
| lynx | @lynx-js/react-rsbuild-plugin | 0.22.9 | 0.22.9 |
| lynx | @lynx-js/rspeedy | 0.19.5 | 0.19.5 |
| lynx | @lynx-js/types | 4.5.0 | 4.5.0 |
| lynx | tsrs | — | 7.1.0 (changed) |
| lynx | typescript | 6.0.3 | — (changed) |
| nitroui | @types/react | 19.3.0 | 19.3.4 (changed) |
| nitroui | nitro-links | 0.7.0 | 0.7.0 |
| nitroui | nitro-ui-cli | 0.7.0 | 0.7.0 |
| nitroui | nitro-ui-core | 0.7.0 | 0.7.0 |
| nitroui | nitro-ui-glass | 0.7.0 | 0.7.0 |
| nitroui | nitro-ui-navigation | 0.7.0 | 0.7.0 |
| nitroui | nitro-ui-renderer | 0.7.0 | 0.7.0 |
| nitroui | react | 19.3.0 | 19.3.1 (changed) |
| nitroui | tsrs | — | 7.1.0 (changed) |
| nitroui | typescript | 7.0.2 | — (changed) |
