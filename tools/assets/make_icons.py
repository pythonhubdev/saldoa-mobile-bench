#!/usr/bin/env python3
"""Builds assets/fonts/SaldoaIcons.ttf and assets/icons.json from the design's SVG icons (SPEC2.md, Assets).

    .toolchains/venv/bin/python tools/assets/make_icons.py

Strokes are outlined with picosvg, then every icon becomes one glyph in a private-use code point. One em is the
icon's box (24 units), the baseline is its bottom edge, so text at font size N draws an N x N icon.
"""
import json
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import SVGPath
from picosvg.svg import SVG

ROOT = Path(__file__).resolve().parents[2]
UPM = 1024
S = 'fill="none" stroke="black" stroke-linecap="round" stroke-linejoin="round" stroke-width="%s"'
LOGO = ("M428.1 584.0C433.1 581.2 431.2 578.4 408.1 555.4C381.8 529.0 379.5 525.5 379.5 511.0C379.5 500.5 382.3 494.6 391.1 486.6"
        "C403.7 475.3 421.8 468.8 618.5 406.0C679.3 386.6 699.0 380.0 704.3 377.3C726.4 366.3 743.0 344.9 749.6 319.0"
        "C752.5 307.8 752.2 281.6 749.2 270.6C740.7 239.8 715.9 220.2 688.5 222.4C681.4 222.9 660.9 228.7 607.5 245.1"
        "C593.2 249.5 564.6 258.3 544.0 264.7C523.4 271.0 495.9 279.5 483.0 283.5C470.1 287.6 454.1 292.5 447.5 294.5"
        "C372.5 317.1 354.3 324.0 333.5 337.7C273.6 377.4 252.1 449.3 282.1 509.1C300.7 546.2 336.9 567.4 405.5 581.6"
        "C423.3 585.2 425.3 585.5 428.1 584.0Z")
ICONS = {  # name: (viewBox, svg body), from design/home.html and design/activity.html
    "eye": ("0 0 24 24", f'<g {S % 1.75}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></g>'),
    "bell": ("0 0 24 24", f'<g {S % 1.75}><path d="M6 9.5a6 6 0 0 1 12 0c0 5.5 2 7 2 7H4s2-1.5 2-7zM10 19.5a2 2 0 0 0 4 0"/></g>'),
    "chevron": ("0 0 24 24", f'<g {S % 1.75}><path d="m9 6 6 6-6 6"/></g>'),
    "settings": ("0 0 24 24", f'<g {S % 1.75}><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></g>'),
    "export": ("0 0 24 24", f'<g {S % 1.75}><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></g>'),
    "plus": ("0 0 24 24", f'<g {S % 1.75}><path d="M12 5v14M5 12h14"/></g>'),
    "search": ("0 0 24 24", f'<g {S % 1.75}><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></g>'),
    "trend-up": ("0 0 24 24", f'<g {S % 2.5}><path d="M7 17L17 7M9 7h8v8"/></g>'),
    "arrow-right": ("0 0 24 24", f'<g {S % 2}><path d="M5 12h14M13 6l6 6-6 6"/></g>'),
    "sparkle": ("0 0 24 24", '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z"/>'),
    "home": ("0 0 24 24", f'<g {S % 1.75}><path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/></g>'),
    "activity": ("0 0 24 24", f'<g {S % 1.75}><path d="M7 20V4M3 8l4-4 4 4M17 4v16M21 16l-4 4-4-4"/></g>'),
    "companion": ("0 0 24 24", f'<g {S % 1.75}><path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12Z"/></g>'
                  '<path d="M12 8.2l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9Z"/>'),
    "wealth": ("0 0 24 24", f'<g {S % 1.75}><path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/></g>'),
    "insights": ("0 0 24 24", f'<g {S % 1.75}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></g>'),
    "logo-upper": ("262 216 498 592", f'<path d="{LOGO}"/>'),
    "logo-lower": ("262 216 498 592", f'<path transform="rotate(180 511 511.5)" d="{LOGO}"/>'),
}


def glyph(view, body):
    x0, y0, w, h = map(float, view.split())
    svg = SVG.fromstring(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}">{body}</svg>').topicosvg()
    k = UPM / h  # the icon's height is one em
    pen = TTGlyphPen(None)
    # SVG y grows down; font y grows up, baseline at the box's bottom
    tpen = TransformPen(Cu2QuPen(pen, 1.0, reverse_direction=True), (k, 0, 0, -k, -x0 * k, (y0 + h) * k))
    for el in svg.xpath("//svg:path"):
        SVGPath.fromstring(f'<svg xmlns="http://www.w3.org/2000/svg"><path d="{el.attrib["d"]}"/></svg>').draw(tpen)
    return pen.glyph(), round(w * k)


def main():
    names, glyphs, metrics, cmap, points = [".notdef"], {".notdef": TTGlyphPen(None).glyph()}, {".notdef": (UPM, 0)}, {}, {}
    for i, (name, (view, body)) in enumerate(ICONS.items()):
        g, adv = glyph(view, body)
        names.append(name); glyphs[name] = g; metrics[name] = (adv, 0)
        cmap[0xE000 + i] = name; points[name] = 0xE000 + i
    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(names); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs)
    # A glyph's left side bearing must equal its xMin (OpenType hmtx). With lsb 0, CoreText, FreeType and the other
    # TrueType rasterisers move each glyph so its ink starts at the pen position, so icons drew up to 3.4 dp left
    # of their box (26 Dec 2026: 10 of 11 apps; Whisker draws the SVGs and was not affected).
    glyf = fb.font["glyf"]
    metrics = {n: (adv, getattr(glyf[n], "xMin", 0)) for n, (adv, _) in metrics.items()}
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=UPM, descent=0)
    fb.setupNameTable({"familyName": "SaldoaIcons", "styleName": "Regular", "psName": "SaldoaIcons",
                       "fullName": "SaldoaIcons Regular", "uniqueFontIdentifier": "SaldoaIcons-Regular-1.0"})
    fb.setupOS2(sTypoAscender=UPM, sTypoDescender=0, sTypoLineGap=0, usWinAscent=UPM, usWinDescent=0, fsSelection=0x40)
    fb.setupPost()
    fb.save(ROOT / "assets/fonts/SaldoaIcons.ttf")
    (ROOT / "assets/icons.json").write_text(json.dumps({k: f"U+{v:04X}" for k, v in points.items()}, indent=1) + "\n")
    print(len(points), "icons")


if __name__ == "__main__": main()
