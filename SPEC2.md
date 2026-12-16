# Saldoa benchmark app: spec v2

Three screens from the Saldoa mobile redesign (Doop canvas `iriqRzs7LD`), built the same way in every framework:
**Welcome** (frame `FV-2Skq6Dv`; its 3D logo is drawn as the plain mark here), **Home** (`YM_y6soFY1`) and **Activity** (`c3DpbFyf-t`).
The design's HTML, with its components expanded, is in `design/`. Where this file and the design differ, this file wins:
it records every place the benchmark simplifies the design and why.

Light theme only, portrait only. No network. State uses only what the framework ships.
Third-party packages are allowed only where this file names them (fonts, icons, and vector drawing
for frameworks that have none), so every app pays for the same things.

## Assets (shared, in `assets/`)

- **Fonts** (SIL OFL): Geist 400/500/600, Geist Mono 400/500/600, Source Serif 4 Display 400 and 400 italic.
  Static instances, bundled in every app. `display` = Source Serif 4 Display, `body` = Geist, `numeric` = Geist Mono.
- **Icons**: `SaldoaIcons.ttf`, an icon font made from the design's own SVG icons (strokes outlined at 1.75 on a 24 grid)
  by `tools/assets/make_icons.py`. Every app draws icons as text in this font, so no app needs an SVG renderer for icons.
  Code points are in `assets/icons.json`. The logo mark is two glyphs (`logo-upper`, `logo-lower`) drawn on top of each other.
- **Sparkline**: drawn with the framework's own vector drawing (path + vertical gradient fill). A framework without
  vector drawing uses `assets/sparkline@3x.png`, rendered from the same path, and the app's README says so.

## Tokens

Colours: bg `#F1EFE7` · surface `#F8F7F1` · sunken `#E6E3D9` · border `#D6D2C6` · text `#0E0D0B` · muted `#55524A`
· faint `#8D897D` · brand `#00724F` · brandSoft `#7FBFA6` · brandWash `#DCEBE3` · onBrand `#FFFFFF` · gain `#2F8F3A`
· gainText `#26762F` · gainWash `#E2EFE0` · loss `#C5392B` · lossText `#A02B1F` · warn `#B5872A` · warnText `#77580C`
· attention `#F6EBD3` · reviewBorder `#E7D3A6` · reviewFill `#FBF4E4`.

Radii: full 999 · 8 · 12 · 16 (lg) · 24 (xl). Spacing: 2 4 8 12 16 24 32.
Type is `family size/line-height weight`. Sizes are dp on Android and pt on iOS.

The system status bar and home indicator are real, not drawn. Content keeps clear of them with the safe-area insets.

## Data (deterministic, integer arithmetic, generated once at module start or on first use)

`MERCHANTS` (20): Swiggy, Zomato, BigBasket, Amazon, Flipkart, Uber, Ola, IRCTC, Airtel, Jio, BESCOM, Netflix,
Spotify, Apollo, Decathlon, Croma, Blinkit, Zepto, MakeMyTrip, PVR.
`CATEGORIES` (8): Food and dining, Groceries, Shopping, Transport, Bills, Health, Entertainment, Transfers.
`MONTHS`: Jan … Dec.

Transaction `i` (0 … 9999), newest first:
- `income = i % 9 == 4`; `review = i % 13 == 6`
- `merchant = income ? "Salary credit" : MERCHANTS[(i * 7) % 20]`; `initials` = first two letters of `merchant`, upper case
- `category = income ? "Income" : CATEGORIES[(i * 5) % 8]`
- `rupees = income ? 20000 + (i * 7919) % 60000 : 40 + (i * 7919) % 4960`
- `time = "<h>:<mm> <am|pm>"` with `h = 1 + (i * 5) % 12`, `mm = (i * 17) % 60` two digits, `pm` when `i % 2 == 0`
- meta text `<category> · <time>`; review rows use `Needs a category · <time>`
- amount text: `+₹` (income) or `−₹` (U+2212), then Indian grouping (last 3 digits, then pairs): `₹1,23,456`
- day group `g = i / 6` (integer division). Label: `Today` (g 0), `Yesterday` (g 1), else `<28 - g % 28> <MONTHS[11 - (g / 28) % 12]>`.
  Group total = signed sum of its rows that pass the filter, formatted like an amount (`−₹3,128`).

Filter counts: All 10000 · Money in 1111 · Money out 8889 · To review 769.

## Shell

Welcome is the first screen at launch. **Log in** replaces it with the tab shell, on Home; nothing animates on that switch.
**Create account** does nothing. There is no way back to Welcome.

Tab bar (design `TabBar`): surface, 1 top rule border, five equal columns, padding 8 top, 4 sides, bottom = max(8, bottom inset).
Each tab: 56×32 icon pill (full radius) holding a 24 icon, gap 4, label `body 12/16 500`. Idle faint; active brand,
pill brandWash. Tabs: Home (`home`), Activity (`activity`), Companion (48 text-coloured orb with a 4 surface ring and the
`companion` icon in bg colour; its top sits 20 above the row and it takes only 24 of layout, then gap 4 and the faint label,
so this label sits 8 higher than the others), Wealth (`wealth`), Insights (`insights`).
Only Home and Activity respond. Both screens stay mounted once visited; Activity mounts on its first visit.
Switching tabs does not animate.

## Welcome

Paper background, everything positioned from the top safe-area edge (`top`) unless it says bottom.
1. Logo lockup at `top + 12`, left 24: logo mark 32 tall (two glyphs: upper brand, lower brandSoft), gap 12,
   `Saldoa` `body 24/32 500` tracking −0.02em.
2. **Hero stage** at `top + 68`, left/right 16, height 440 (scaled down to fit on screens shorter than 780 dp of content
   height, never under 320), sunken, radius 24, clipped. Inside:
   - the **plain logo mark** (the two icon-font glyphs, upper brand and lower brandSoft) 160 tall, centred in the stage;
   - chip at left 16, bottom 16: height 32, padding 0 12, full radius, surface, 1 border, 6 brand dot, gap 8,
     `Bank · Card · Invest · Loan` `body 12/16 500` muted.
3. Copy at 32 below the stage, left/right 24: `Your money,` newline, `one` (italic, brand) ` clear picture.` in
   `display 32/40 400` tracking −0.5; then 8 gap and `Bank accounts, cards, investments and loans, together in one view.`
   `body 16/24` muted.
4. Actions pinned 32 above the bottom safe-area edge, left/right 16, columns 1.4fr and 1fr, gap 8:
   - **Create account**: height 56, full radius, brand, padding 0 8 0 24, label `body 16/24 500` onBrand, right a
     40 surface circle with the `arrow-right` icon (16) in brand.
   - **Log in**: height 56, full radius, transparent, 1 border, centred label `body 16/24 500` text.
5. Entrance: title, subtitle, chip and actions rise 12 and fade in over 900 ms, easing cubic-bezier(.3,.7,.3,1),
   delays 0, 100, 500 and 200 ms. The animation starts on the first frame.

### 3D logo

The logo mark's half (`design/logo-half.svg`, path in a 1024 grid) extruded 0.36 deep with a 0.14 bevel (10 segments),
two copies: upper in brand (roughness .28, clear coat 1), lower rotated 180° in brandSoft (roughness .36, clear coat .7).
Perspective camera, 26° vertical field, at z 16; hemisphere light plus key, fill and rim lights as in the design's
three.js scene. Over 1400 ms (ease-in-out cubic) the pose goes from `[0,-0.9,0.8,-1.0,0.35,1.4]` to
`[0,0.42,0.9,-0.4,0.18,0.3]` (`[x, y, scale, rotateY, rotateX, halfSeparation]`), then it idles: rotateY +0.09·sin(0.62 t),
rotateX +0.03·sin(0.41 t), y +0.03·sin(0.8 t). It renders every frame while Welcome is on screen and stops when it is not.

**Not used in the benchmark** (decided 16 December 2026 with DVNKS): the design's 3D logo is replaced by the plain logo
mark, so Welcome compares the frameworks themselves and not their 3D libraries or native-view embedding. The native 3D
views written first (`shared/android/Logo3DView.kt`, `shared/ios/Logo3DView.swift`, `assets/logo-half.mesh`) are kept
for a later, separate 3D comparison but no app includes them.

## Home (one vertical scroll; the top bar scrolls with it)

1. **Top bar**, height 56, padding 0 16: logo lockup (mark 24, word `body 20/24 500`), then on the right, gap 4:
   *Hide amounts* (44 square, `eye` icon 20 muted), *Alerts* (40 circle, `bell` icon 20 muted, 8 loss dot at
   top 8 right 9 with a 2 surface ring), avatar (40 circle, text colour, `AM` `body 14 600` bg colour, 4 left margin).
2. **Greeting**, padding 8 16 0: `WEDNESDAY · 9 DECEMBER` `numeric 12/16` tracking 0.06em faint; 4 gap;
   `Good evening, ` + `Aarav` (italic, brand) + `.` in `display 32/40 400` tracking −0.5.
3. Content column, padding 24 16 0, gap 16:
   - **Attention bar**: padding 12 16, radius 16, attention fill, row gap 12: 28 warn circle with `3` `numeric 13 600` white;
     `3 things need you` `body 14/20 600` warnText over `HDFC card due in 4 days · 1 bank sync late` `body 12/16` warnText
     (one line, ellipsis); `chevron` icon 20 warnText.
   - **Net worth panel**: surface, 1 border, radius 24, padding 20.
     Row: `Net worth` `body 14/20` muted | `Updated 6:02 pm` `numeric 12` faint.
     6 gap, amount: `₹` `numeric 24` faint (raised 4, 2 right) + `18,42,300` `numeric 40/48 500` tracking −0.03em.
     6 gap, row gap 8: trend badge (height 24, padding 0 8, radius 8, gainWash, `trend-up` icon 12 + `+₹62,140 · 3.5%`
     `numeric 12/16 500` gainText) + `since 1 Dec` `body 12` faint.
     12 gap, sparkline 48 tall, 4 wider than the panel content on each side: points (x on a 358 wide, y on a 48 tall box)
     0,40 30,37 60,38 90,32 120,33 150,28 180,30 210,24 240,25 270,18 300,16 330,12 358,8; 2 wide gain line, round joins;
     filled below to the bottom with gain at 16 % opacity at the top fading to 0.
     16 gap, 1 border rule, 14 gap, three columns (1fr 1fr auto, gap 12, bottom aligned): `You own` / `₹24,08,900`,
     `You owe` / `₹5,66,600` (label `body 12/16` muted, value `numeric 16/24`), and `Wealth` + `chevron` 16 in brand
     `body 14/20 500`.
   - **Month panel**: same panel. Row `December so far` | `22 days left`. 10 gap `Left over` `body 12/16` muted;
     amount `₹` 20 + `41,550` `numeric 32/40 500`. 14 gap, two columns gap 12: legend (8 square radius 2, brand or faint,
     gap 6, `Money in` / `Money out` `body 12/16` muted) over `₹1,20,000` / `₹78,450` `numeric 16/24`.
     16 gap, 1 rule, 16 gap, progress: `Monthly budget` `body 14/20 500` | `₹78,450 of ₹1,05,000` `numeric 13` muted;
     8 gap, track 8 tall radius 4 sunken with a 75 % warn fill; 6 gap `Spending a little fast for the 9th` `body 12/16` muted.
   - **Section header** (height 32, 8 less gap below): `What stands out` `body 18/28 600` tracking −0.01em | `All insights`
     `body 14/20 500` brand.
   - **Insights**: horizontal pager, cards 296 wide, gap 12, bleeding to the screen edges with 16 padding, snapping to
     each card. Three cards (surface, 1 border, radius 16, padding 16, gap 8; kind `numeric 11/16` tracking .06em upper case
     faint after a 6 dot; title `body 16/24 600`; body `body 14/20` muted; link `body 14 500` brand + `chevron` 16):
     1. loss dot, `Spending`, `Eating out is up 32% this month`, `₹14,820 so far against ₹11,230 by this date in November.`, `Ask Companion why`
     2. gain dot, `Saving`, `Best savings rate in 6 months`, `You kept 34.6% of income in November, up from a 26% average.`, `See the figures`
     3. faint dot, `Bills`, `₹6,420 due this week`, `HDFC card, BESCOM and Airtel are due before Sunday.`, `See what's due`
     Below, centred, gap 6 (4 less gap above): page dots 6×6 border colour; the current one 18 wide, text colour.
     The dot follows the page.
   - **Section header** `Recent` with `See all`.
   - **Recent**: surface, 1 border, radius 16, clipped, rows divided by 1 border: transaction rows (below) for
     Swiggy / `Food and dining · 8:42 pm` / `−₹486`; Salary (gain, `AC`) / `Acme Labs · 1 Dec` / `+₹1,20,000`;
     BigBasket / `Groceries · 7 Dec` / `−₹2,318`.
   - **Companion entry**: radius 24, padding 16, text-colour fill. Row gap 8: 28 brand circle with `sparkle` icon 14 white,
     `Ask Companion` `body 14/20 600` bg colour. 12 gap, field 44 tall, full radius, white 8 % fill, white 14 % border,
     `Ask anything about your money…` `body 14` `#A8A59B`. 10 gap, row gap 8, clipped: two pills 32 tall, padding 0 12,
     white 10 % fill, `body 13` bg colour: `Why is eating out up this month?`, `What's due this week?`.
4. 32 below the content, the scroll ends.

**Hide amounts** toggles a state: when on, every amount on Home (net worth, left over, the split values, the legend values,
the budget figure and the Recent amounts) shows the same number of `•` as its digits, and the eye button gets a brandWash
fill and brand icon. (The design blurs; blur on text is not available everywhere, and masking is what the shipped app will do.)

## Activity

Fixed header, then one virtualized list (the framework's own) that scrolls under nothing:
1. **Title row**, padding 8 16 0: `Activity` `display 32/40 400` tracking −0.5; right, gap 8: three 40 circles —
   `settings` (surface, 1 border), `export` (surface, 1 border), `plus` (text colour fill, bg-colour icon).
2. **Search**, padding 16 16 0: 48 tall, full radius, surface, 1 border, padding 0 16, gap 12, `search` icon 20 faint,
   a real text field, placeholder `Search merchants, notes or amounts` `body 14/20` faint. Typing filters (below).
3. **Filters**, padding 12 16 0, gap 8: chips (height 32, padding 0 12, full radius, `body 12/16 500`):
   `All`, `Money out`, `Money in`, `To review · 769`. Selected: text-colour fill and border, bg-colour text.
   Idle: surface, 1 border, muted text. `To review` idle shows a 6 brand dot before its label.
4. **List**, starting 16 below the filters. Items, in order:
   - **Summary** (first item, only when the search is empty and the filter is All): margin 0 16, padding 12 16,
     radius 16, sunken, three columns spread apart: `December` / `142 payments`, `In` / `₹1,20,000` (gainText),
     `Out` / `₹78,450`; labels `body 12/16` muted, values 2 below in `numeric 14/20 500`.
   - **To review** group (only with All and an empty search): header `To review` (warnText) with count `2`, then
     transactions 6 and 19, in a card with reviewFill and a reviewBorder border.
   - Then each day group that has a match: **header** padding 24 20 8 20 (so 16 + 4 inset), `Today` `body 14/20 600`,
     total right `numeric 12` faint, baseline aligned; then its rows in a **card** (surface, 1 border, radius 16, rows
     divided by 1 border). The card is drawn per row: the first row has the top corners, the last the bottom corners.
   - 32 bottom padding.
   Item heights are fixed: summary 62, group header 52, row 65 (its 1 rule above plus 64), the last row of a card 66.

**Filter** chips and the search combine (a row must pass both). Choosing a chip, or any change to the search text,
rebuilds the list and scrolls it to the top. Search matches the merchant or category, case-insensitive, substring.

### Transaction row (design `ListRow`), 64 tall
Padding 8 16, gap 12: 40 square, radius 12, sunken, initials `body 14/20 600` muted · merchant `body 16/24 500`
(one line, ellipsis) over meta `body 14/20` muted · amount `numeric 16/24 500` right aligned, gainText when income,
else text colour. In Activity the row sits inside a card inset 16 from the screen edges.

## Markers

One log line each, containing exactly (once per process):
- `SALDOABENCH welcome_ready`: first frame with Welcome's text and buttons (the plain logo included).
- `SALDOABENCH home_ready`: first frame of Home's content after **Log in**.
- `SALDOABENCH activity_ready`: first frame of Activity's content.

Write the marker from the framework's after-paint hook where it has one, else after the commit that shows the content.
How a marker is turned into a frame time is the harness's job.

## Ids

Android application id and iOS bundle id `in.saldoa.bench.<app>` (Whisker: `com.saldoa.bench.whisker`), `<app>` one of
`flutter dartnative nsh nshrust exact reactnative loom whisker nitroui one`.

## What changed from v1

- New screens from the redesign; Welcome added, with an entrance animation; the plain logo stands in for its 3D model.
- Real fonts and an icon font in every app (v1 used the system font and no icons).
- Activity is a sectioned list with headers, cards and a text search, not a flat list of identical rows.
- Home has a horizontal pager and a masking toggle instead of the range selector and bar chart.
