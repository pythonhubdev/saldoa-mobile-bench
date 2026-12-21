# Saldoa benchmark app: Flutter

The three SPEC2.md screens (Welcome, Home, Activity) in Flutter, using only `package:flutter/widgets.dart` (no Material),
with the shared fonts and icon font from `assets/`. Application id `in.saldoa.bench.flutter`.

## v3

Versions: Flutter 3.50.3 stable (framework 493b58a7f9, engine c2f14115ad, Dart 3.14.3), the newest stable release on
20 December 2026 (`git tag` on the stable channel; no `flutter upgrade` needed). Renderer: Impeller (the Android default).

Build (release, arm64-v8a only; the Flutter Gradle plugin keeps R8 and resource shrinking on in release):

```sh
flutter pub get
flutter build apk --release --target-platform android-arm64
cp build/app/outputs/flutter-apk/app-release.apk ../../results/builds/v3/flutter.apk
```

Performance guidance applied (https://docs.flutter.dev/perf/best-practices,
https://docs.flutter.dev/perf/rendering-performance, https://docs.flutter.dev/cookbook/lists/long-lists):

- Lazy list with every extent known up front: `ListView.builder` + `itemExtentBuilder` (top 16, summary 62, header 52,
  row 65, last row of a card 66, footer 32). `padding: EdgeInsets.zero` so ListView does not add the status-bar inset.
- `setState` localised: Activity's header is built once; the chips row and the list listen to `ValueNotifier`s; the
  search placeholder listens to the text controller; Hide amounts rebuilds only the amount texts and the eye button.
- Small `StatelessWidget`s instead of helper functions; every `TextStyle` is `const`, so most `Text`s are `const`.
- No clipping where a decoration does: the Welcome stage, the Recent card and the Activity cards are rounded
  decorations (the card border is the card's own fill, the rows' fills carry the inner corners); no `ClipRRect` anywhere.
  The Companion pills use one rectangular clip (`UnconstrainedBox(clipBehavior: hardEdge)`) instead of a scroll view.
- Welcome's fade is a `FadeTransition` (no rebuild for opacity) and the rise reuses a prebuilt child; the curves are made
  once per screen (late final fields), not per build. No `Opacity` widget, no `saveLayer`-triggering widgets (ShaderMask, ColorFilter).
- `StringBuffer` for amount formatting; the digit RegExp for masking is made once.

Not applicable: image advice (no images), intrinsic passes (none used), web advice.

Sentinel (BENCH BUILD RULE): the list sits on a `ColoredBox(#FF00FF)`, inset one physical pixel from the list's top and
bottom edges (those edges fall between device pixels; drawn to the edge, the sentinel blended into the half-covered
last pixel row as a pink seam even with every item drawn). Every item paints its full width opaque: the
16 top and 32 bottom fillers and the header/summary items are `ColoredBox(bg)`; each card row is `ColoredBox(bg)` around
the card's border-colour rounded box around the row's rounded fill, so the card's outer corners show bg, not magenta.

Fixed from v2 — Insights carousel: a horizontal `ListView.builder` (itemExtent 308 = 296 card + 12 gap, 16/4 padding) with a small
  `CardSnap` ScrollPhysics (PageScrollPhysics' rule for a 308 step) so it snaps to each card; it sits outside the Home
  column's 16 padding. v2's `PageView(viewportFraction: 308/width)` sat inside the padded column, so its cards were
  260 wide, not 296.

Differences from SPEC2: none known. The Companion orb keeps the design's soft shadow (as in v2).
