# v3 versions: Android runs 1–2 (20–21 Dec), Android run 3 and iPhone run (22 Dec)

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
