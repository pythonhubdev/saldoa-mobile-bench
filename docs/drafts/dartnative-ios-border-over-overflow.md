# Draft issue (not filed): iPhone draws a Container's border over children that overflow it

**DartNative** 1.16.0 (framework 5239da69b2a), seen in an iPhone release build; Android draws it correctly.
Not yet re-checked on 1.17.0: no iPhone was connected on 26 Dec. Re-check before filing.

**Device:** iPhone 15 Pro Max, iOS 27.3. Release build (`dn build ios --release`).

## What happens

A `Container` has a `BoxDecoration` with a top border. A child is placed above the container with
`Stack(clipBehavior: Clip.none)` and `Positioned(top: -24)`, so it overflows the container's top edge.

- **Android (and Flutter on both platforms):** the overflowing child covers the border line.
- **iPhone:** the border line is drawn across the child.

This looks like the decoration's border being drawn as the native view's layer border. On iOS a `CALayer` border
is composited above the layer's sublayers, so it ends up on top of every child. In Flutter a `BoxDecoration`
border is painted before the children.

## Minimal repro

```dart
import 'package:flutter/widgets.dart';

void main() => runApp(const Directionality(textDirection: TextDirection.ltr, child: Repro()));

class Repro extends StatelessWidget {
  const Repro({super.key});
  @override
  Widget build(BuildContext context) => Container(
        color: const Color(0xFFF1EFE7),
        alignment: Alignment.bottomCenter,
        child: Container(
          height: 120,
          decoration: const BoxDecoration(
            color: Color(0xFFF8F7F1),
            border: Border(top: BorderSide(color: Color(0xFFD6D2C6), width: 4)),
          ),
          child: Center(
            child: SizedBox(width: 56, height: 24, child: Stack(clipBehavior: Clip.none, children: [
              Positioned(top: -24, left: 0, child: Container(
                width: 56, height: 56,
                decoration: const BoxDecoration(color: Color(0xFF0E0D0B), shape: BoxShape.circle),
              )),
            ])),
          ),
        ),
      );
}
```

(The 4-wide border only makes the line easy to see; the app uses a 1-wide one.)

**Expected:** the black circle covers the grey line where they overlap, as it does on Android and in Flutter.
**Actual (iPhone):** the grey line crosses the black circle.

## Where we saw it

Saldoa benchmark app (`apps/dartnative/lib/main.dart`, `TabBar` and `CompanionTab`). The Companion button sits
20 above the tab bar, and on iPhone the tab bar's top border runs through it. Screenshots are kept outside git
(`results/v3/ios/data/ref/dartnative/home.png`, with Flutter's for comparison).

## Workaround (not applied)

Draw the line as its own 1-high child under the row, instead of as a border on the bar.
