# dartnative_bench

A **DartNative** app, made by `dn create`.

## Run it

```sh
dn pub get
dn run -d <device-id>
```

DartNative apps need a licence. Subscribe at
[dartpub.dev/framework](https://dartpub.dev/framework), copy your licence key
(`dnk_...`) from the Framework panel, and set it once:

```sh
dn config --license-key dnk_...
```

After that, `dn run` works on every platform. If you prefer not to store the
key, pass it on each run instead: `dn run --dart-define=DN_LICENSE_KEY=dnk_...`.

Use **`dn`** for every run, build and package command.

## Make it yours

- **Your UI**: edit `lib/main.dart`.
- **App icon and launch screen**: add `dartnative_splash: ^1.0.0` under
  `dependencies` in `pubspec.yaml`, and this section at the end of the file
  (the launch screen's colour and image; the plugin's page on dartpub.dev
  lists the other settings):
  ```yaml
  dartnative_splash:
    background_color: "#000000"
    image: assets/dn-logo.png
  ```
  Run `dn pub get`. Replace `assets/dn-logo.png` with your logo (at least
  1024×1024 pixels), then make the icon and the launch screen in one step:
  ```sh
  dn pub run tool/generate_app_assets.dart --source=assets/dn-logo.png --bg=#000000
  ```
  `--bg` is the icon's background colour. To remake only the launch screen:
  `dn run-tool dartnative_splash:setup`.
- **Packages and plugins**: browse [dartpub.dev](https://dartpub.dev). Add a
  package to `pubspec.yaml` in the form its page shows, run `dn pub get`, and
  import it. Pure-Dart packages from pub.dev work as they are.
- **Generated code** (json_serializable, freezed, Hive adapters): add
  `build_runner` and the generator under `dev_dependencies`, then run
  `dn pub run build_runner build`.

## The native app files

`ios/Runner/AppDelegate.swift`, `ios/Runner/SceneDelegate.swift`, and
`Application.kt` and `MainActivity.kt` under `android/app/src/main/kotlin/`
are empty classes. Each one inherits from a DartNative class that starts the
app, so there is nothing in them to keep in step. Add native code there when
you need it, and call the parent class's version of any method you override.

Two settings the app relies on: the scene section in `ios/Runner/Info.plist`,
which tells iOS to use `SceneDelegate`, and `LaunchTheme` in
`android/app/src/main/res/values*/styles.xml`, which the Android manifest
gives the app's screen.

## Weekend update (26 December 2026)

- DartNative **1.16.0 → 1.17.0** (`dn upgrade`; framework abec7afb1aa, Dart 3.14.4); `dn pub upgrade
  --major-versions` changed only `dn_plugins.lock` (records 1.17.0). Release notes (github.com/DartNative/dartnative
  releases, dartnative.com/changelog): no change to startup, lists, taps or memory in 1.17.0. Store builds (`dn build
  ipa`, `appbundle`, archive) now stop without a licence key; our `dn build apk --release` and `dn build ios --release`
  are not store builds and still read the key set with `dn config` (never printed).
- Release check (26 Dec): the iPhone build has an AOT `App.framework/App` and no `kernel_blob.bin`; the key is
  compiled in (subscriber key, which the licence allows for shipping our own apps).
- Icon font fixed (`docs/icons-26dec.md`). The iPhone tab bar's top line drawing over the Companion button is a
  DartNative iOS issue (`docs/drafts/dartnative-ios-border-over-overflow.md`); our code is unchanged.

## v3 (Saldoa benchmark)

Versions: DartNative 1.16.0 (framework 5239da69b2a, engine 543805cff5, Dart 3.14.4), the newest release on
20 December 2026 (`dn releases`; upgraded from 1.14.0 with `dn upgrade`). The `dartnative`, `dartnative_android` and
`dartnative_ios` packages come with the SDK.

Build (RELEASE, arm64-v8a; the licence key is the one set with `dn config`, passed as a define so it is never typed
or printed; the DartNative Gradle plugin keeps R8 and resource shrinking on in release):

```sh
dn pub get
dn build apk --release --target-platform android-arm64 --dart-define=DN_LICENSE_KEY=<key from dn config>
cp build/app/outputs/dn-apk/app-release.apk ../../results/builds/v3/dartnative.apk
```

The release build launches on the phone (in v2 the release build opened to "App Temporarily Unavailable" and a
profile build was used instead).
`android/app/build.gradle.kts` leaves out the runtime's x86_64 libraries, which `--target-platform` did not drop.

The code is the Flutter app's v3 tree (see ../flutter/README.md for the shared performance changes: const styles,
localised state, StatelessWidgets, decorations instead of clips), with these DartNative differences:

- Activity list: `FastList` (RecyclerView) with `recycleItems: true` and the default window (`cacheExtent` 250 pt), as
  DartNative's own scrollable benchmark (benchmarks/scrollable) uses it. FastList's `itemExtent` takes one height for
  all rows and these differ, so each item sets its own fixed height. Filter/search changes call `jumpToItem(0)`.
- Insights carousel: a horizontal `FastList` of 296 x 176 cards, 12 apart, the first 16 from the screen edge, placed
  outside the Home column's 16 padding (no `Transform.translate`). DartNative's `PageView` only pages whole viewports
  (`viewportFraction` must be 1; v2 passed 308/width, the assert is stripped in release, and v2 showed one card per
  page, nearly full width). Its docs say a carousel that shows its neighbours is a horizontal FastList.
  **It does not snap to each card** (FastList has no per-item snapping, only whole-viewport paging). The dots follow
  the scroll offset (the last dot when scrolled to the end).
- Welcome's fade is `Opacity` + `Transform` (native view alpha/translation), not `FadeTransition`.
- The search field is DartNative's native `TextField` with the placeholder as its hint.

Licence: at launch the app exchanges the key for a daily token over the network. The phone is offline, so the log
shows `[DN] Licence exchange deferred — could not reach the licence server (10030ms)` about 10 s after launch; the app
keeps running (it is not refused). That exchange runs in the background during the first seconds of every cold start.

Sentinel: as in the Flutter app (without the one-pixel inset, which DartNative's native list did not need); the FastList sits on a `ColoredBox(#FF00FF)` and every item is opaque full width.
