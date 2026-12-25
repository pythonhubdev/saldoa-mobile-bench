# Icon check, 26 December 2026

The DartNative maintainer reported a problem with icons and their positions in our DartNative app, and mentioned an
odd icon bug in React Native. I checked every app's icons on both phones against the design. Screenshots are kept
out of git: the iPhone references from 23 Dec are in `results/v3/ios/data/ref/<app>/`, and the Android frames
come from run 3's recorded videos (`results/v3/android/data/mi11xpro-v3-run3/r0-<app>-recorded.mp4`).

## 1. Our icon font put icons off-centre in 10 of 11 apps (fixed)

**Cause.** `assets/fonts/SaldoaIcons.ttf`, made by `tools/assets/make_icons.py`, gave every glyph a left side
bearing (hmtx lsb) of 0. The glyph outlines are drawn inside a 24-unit box, so their real left edges (xMin) are well
inside it. TrueType rasterisers place a glyph so that its left edge sits at the pen position plus the lsb, so every
icon was drawn with its ink starting at the left edge of its box. This is not a framework bug: the font was wrong.

I checked this outside the apps by drawing three glyphs at the pen origin, at font size 1024:

| Glyph | Correct ink | CoreText (iOS), old font | FreeType (Android), old font | Both, fixed font |
| - | - | - | - | - |
| chevron | 347–677 | 0–329 | 0–330 | 347–677 |
| plus | 176–848 | 0–671 | 0–672 | 176–848 |
| home | 91–933 | 0–841 | 0–842 | 91–933 |

**What it looked like.** The table shows how far each icon's ink centre sat from the centre of the shape around it,
in dp or pt (negative means left). The design value is 0. Each shift is the glyph's left bearing at that size: home
2.1 at 24, plus 3.4 at 20, arrow 2.7 at 16, Companion 1.4 at 24. Chevrons were off by 4.4 at 16 and 5.4 at 20, but
they have no surrounding shape, so they are not in the table.

Android (Mi 11X Pro, run-3 video):

| App | Home tab (pill) | Companion (circle) | Plus (Activity) |
| - | - | - | - |
| Flutter | -2.3 | -1.6 | -3.2 |
| DartNative | -2.3 | -1.8 | -4.1 |
| RN | -2.3 | -1.8 | -3.4 |
| RN + Loom | -2.3 | -1.8 | -3.4 |
| One | -2.3 | -1.6 | -3.4 |
| Lynx | -2.0 | -1.4 | -3.4 |
| NitroUI | -2.0 | -1.4 | -3.4 |
| NSH (TS) | -2.0 | -1.4 | -3.4 |
| NSH (Rust) | -2.0 | -1.4 | -3.4 |
| Whisker | +0.2 | 0.0 | +0.2 |
| Rune | -2.0 | -1.4 | -3.4 |

iPhone (15 Pro Max, reference screenshots of 23 Dec):

| App | Home tab (pill) | Companion (circle) | Arrow (Welcome) | Plus (Activity) |
| - | - | - | - | - |
| Flutter | -2.0 | -1.5 | -2.6 | -3.5 |
| DartNative | -2.5 | -1.7 | -3.0 | -3.8 |
| RN | -2.5 | -1.7 | -3.0 | -3.8 |
| RN + Loom | -2.7 | -1.8 | -3.2 | -4.0 |
| One | -2.2 | -1.3 | -2.7 | -3.5 |
| Lynx | -2.2 | -1.3 | -2.7 | -3.5 |
| NitroUI | -2.2 | -1.3 | -2.7 | -3.5 |
| NSH (TS) | -2.2 | -1.3 | -2.7 | -3.5 |
| NSH (Rust) | -2.2 | -1.3 | -2.7 | -3.5 |
| Whisker | -0.2 | 0.0 | 0.0 | 0.0 |
| Rune | -2.3 | -1.3 | -2.8 | -3.3 |

Whisker is the exception because it draws the design's SVGs (`apps/whisker/src/icons.rs`) and does not use the font.
Vertical placement was within 0.5 in every app except the DartNative iPhone item below. Glyph sizes matched the
design everywhere.

**Fix.** `make_icons.py` now sets each glyph's lsb to its xMin. The shipped font was patched the same way: only the
lsb values change, and the outlines stay the same. The fixed font was copied to every app that bundles one, and all
apps that use it are being rebuilt. The measurements are by `iconmeasure.py` (scratch script): it finds the shape by
its fill colour and the icon by its colour, and compares the centres of their bounding boxes.

Residuals to re-check once a phone is connected: about 0.3–0.5 more to the left in DartNative, RN and RN + Loom on
iPhone, and 0.7 for DartNative's plus on Android. These may be how those apps round the position of the shape.

## 2. DartNative on iPhone: the tab bar's top line is drawn across the Companion button (framework)

The Companion button sits 20 above the tab bar and overflows it. On Android, and in Flutter on both phones, the
button covers the tab bar's top border. In the DartNative iPhone build (1.16.0), the 1-wide border line runs across
the black button. Our code is the same as the Flutter app's, which draws correctly: a `BoxDecoration` top border, and
a `Stack(clipBehavior: Clip.none)` with `Positioned(top: -24)`. So this looks like DartNative's iOS side drawing the
border above its children (a `CALayer` border is drawn above sublayers). It has not been re-checked on 1.17.0. A
minimal repro and a draft issue are in `docs/drafts/dartnative-ios-border-over-overflow.md`. Nothing has been
filed, and our app is unchanged: the workaround, drawing the line as its own child, is written down but not applied.

## 3. React Native and RN + Loom on iPhone: the app fonts were not in the Xcode projects (fixed in the project)

In the v2 iPhone screenshots, the RN app drew emoji where the icons should be. Without the font, iOS falls back to
Apple Color Emoji, which maps those private-use code points to old carrier emoji. On 22 Dec the v3 iPhone builds were
fixed by copying the fonts into the built `.app` and adding `UIAppFonts` before signing. That is why the 23 Dec
screenshots are right, but the Xcode projects still had no fonts. Both projects now bundle the nine fonts as
resources (`ios/SaldoaBench/Fonts/`) and list them in `UIAppFonts`, which is Apple's documented way to add fonts to
an app. A plain release build therefore has them, with no step after the build.

## After the fix

The rebuilt apps still need checking on the phones. When a phone is connected, the same measurement is run on the
new builds, and the after screenshots go next to the before ones, outside git.
