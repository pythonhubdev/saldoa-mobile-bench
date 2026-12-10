# Saldoa benchmark app: spec v1

Two representative Saldoa screens, built the same way in every framework: **Overview** (Home) and **Activity**.
No network, no images, no custom fonts, no third-party UI, state or list packages. State uses only what the
framework ships. Every app is light mode, portrait, and uses the platform's system font.

## Tokens
paper `#F1EFE7` · raised `#F8F7F1` · sunken `#E6E3D9` · ink `#0E0D0B` · inkMuted `#55524A` · inkFaint `#8D897D`
· emerald `#00724F` · white `#FFFFFF`. Every corner is square. Rules are 1 dp `sunken`. Gutter 20.

## Data (deterministic, integer arithmetic, generated once at module start or first use)
`MERCHANTS` (20): Swiggy, Zomato, BigBasket, Amazon, Flipkart, Uber, Ola, IRCTC, Airtel, Jio, BESCOM, Netflix,
Spotify, Apollo, Decathlon, Croma, Blinkit, Zepto, MakeMyTrip, PVR
`CATEGORIES` (8): Food, Groceries, Shopping, Travel, Bills, Health, Fun, Transfer

Transaction `i` (0 … 9999):
- `income = i % 9 == 4`; `review = i % 13 == 6`
- `merchant = income ? "Salary credit" : MERCHANTS[(i * 7) % 20]`
- `category = income ? "Income" : CATEGORIES[(i * 5) % 8]`
- `rupees = income ? 20000 + (i * 7919) % 60000 : 40 + (i * 7919) % 4960`
- `day = 28 - (i / 6) % 28` (integer division), `month = MONTHS[(11 - (i / 168) % 12)]`
- amount text: `+₹` or `−₹` (U+2212) then Indian grouping (last 3 digits, then pairs): `₹1,23,456`
- meta text: `<category> · <day> <month>`

`chart(range, j)` for `j` in 0…47, `range` in 0…3: `24 + (j * 37 + range * 53) % 60 + j` dp tall (max 131).

## Shell
Bottom bar, 56 dp plus bottom inset, `raised`, top rule, two equal tabs: `Overview`, `Activity`; selected emerald
semibold 14, idle inkMuted 14. Content keeps clear of the status bar. Both screens stay mounted once visited; Activity
mounts on its first visit. Nothing animates on a tab switch.

## Overview (one vertical scroll, gap 24, gutter 20, paper)
1. `Good morning` 14 inkMuted; `Saldoa` 22 semibold ink.
2. `NET WORTH` 11 inkMuted; `₹24,86,320` 40 bold ink; `+₹42,180 this month` 14 emerald.
3. Range selector: `1M 3M 6M 1Y`, four equal 36 dp cells, selected emerald fill + white text, others sunken + ink.
   Choosing one changes the chart (state).
4. Chart: 48 bottom-aligned bars in a row 132 dp high, equal width, 2 dp gap, emerald; the last bar ink.
5. Two equal tiles (raised, padding 16, gap 12): `Income` / `₹1,84,000`; `Spending` / `₹96,420` (13 muted, 20 semibold).
6. `Where it went` 16 semibold, five rows (gap 12): name and amount 14 in a row, then a 6 dp sunken track with emerald
   fill: Food 82 %, Groceries 64 %, Shopping 51 %, Bills 38 %, Travel 22 %; amounts ₹18,240 ₹14,310 ₹11,480 ₹8,560 ₹4,930.
7. `Recent` 16 semibold, transactions 0…5 as rows.

## Activity
- Header: `Activity` 22 semibold, then `<n> transactions` 14 inkMuted.
- Filter chips, four equal 36 dp cells, as the range selector: `All`, `Income`, `Spending`, `Review`. Choosing one
  filters the 10,000 transactions and scrolls the list to the top (state). Counts: 10000 / 1111 / 8889 / 769.
- A virtualized list (the framework's own) of every match, fixed row height.

## Transaction row (64 dp, bottom rule)
36 dp square `sunken` mark with the merchant's first letter (15 semibold) · gap 12 · merchant 15 medium over meta 12
inkMuted · amount 15 semibold, right aligned, emerald when income, else ink. Horizontal padding 20 in Activity, 0 in Overview.

## Markers
One log line each, containing exactly: `SALDOABENCH home_ready` (first Overview commit/frame, once per process) and
`SALDOABENCH activity_ready` (first Activity commit/frame, once).

## Ids
Android application id and iOS bundle id `in.saldoa.bench.<app>`, where `<app>` is one of
`flutter dartnative nsh exact reactnative loom whisker nitroui`.
