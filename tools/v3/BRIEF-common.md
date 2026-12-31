# v3 build brief (shared by every framework)

Repo: the clone this file is in (~/Documents/framework-benchmarks/mobile), branch `bench-2026-12-31` (already checked out).
The app spec is SPEC2.md (three screens: Welcome with the plain logo, Home, Activity with 10,000 rows). Read it first.
The v2 app for each existing framework is in apps/<name>; read its README and the "Known unfairness" notes in METHODOLOGY.md.

Rules
- Touch only your own app folder(s). Do not edit tools/, shared files, other apps, SPEC2.md or METHODOLOGY files.
  Do not commit, push, switch branches or stash: the coordinator commits. Never print or write the DartNative licence key.
- Use the latest stable release of the framework (or newest commit where there are no releases) as of today, 2026-12-20,
  and of its list/runtime pieces. Record exact versions/commits.
- Look for the framework's own performance / optimisation documentation page(s). Apply every recommendation that applies
  to these screens; list each one with its URL and what you did (or why it does not apply). If there is no such page,
  follow the framework's own examples and say which.
- Release build, arm64-v8a, the same application id as before (`in.saldoa.bench.<app>`, Whisker `com.saldoa.bench.whisker`).
  Keep R8/resource shrinking where there is a Java/Kotlin layer. No debug/inspector/dev menus in the build.
- Markers (SPEC2 "Markers") must still be logged exactly once each, from the after-paint hook or after the commit.
- BENCH BUILD RULE (blank detection): paint the Activity list's own background (the scroll container behind the items)
  #FF00FF. Every list item (summary, "To review" header and rows, day headers, transaction rows, the bottom padding /
  footer, any spacer) must paint its FULL WIDTH with its normal opaque colour (bg #F1EFE7 around the card, the card's own
  colour inside), so a fully drawn list shows no magenta at rest. Any gap inside the list (top 16, bottom 32, the 16 side
  insets around cards, the rounded corners' outsides) must be covered by an item's own opaque background, not by the
  list background. Nothing outside the list may be magenta.
- Output: copy the final APK to results/builds/v3/<app>.apk. Put the exact build command(s) and versions in the app's
  README.md (a short "v3" section).

Phone (shared; one user at a time)
- A Mi 11X Pro is attached (serial a1a0b6a7). `adb shell input` is refused there. Use ONLY tools/v3/dev.sh, which takes a
  lock: `tools/v3/dev.sh install results/builds/v3/<app>.apk`, then
  `tools/v3/dev.sh shot <package> ../scratch/<app>-v3` (cold start, taps Log in, taps the Activity tab; writes
  -welcome/-home/-activity PNGs and prints markers/crash lines). Look at the screenshots: every screen must match SPEC2
  (layout, fonts, icons, colours) and the Activity screenshot must show NO magenta. `tools/v3/dev.sh log <package>`
  shows recent log lines. Do not hold the phone for long and do not run benchmarks.
- adb is at ~/Library/Android/sdk/platform-tools/adb.

Timebox: if a framework will not build or run after about 90 minutes of real effort, stop and report why.

Final report (your last message): versions; build command; perf-doc recommendations applied (URL -> change) and skipped
(why); every way the app differs from SPEC2 and why; how the sentinel is implemented; APK path; screenshot paths and
whether you checked them; anything the measurer must know (e.g. a different tap point, a list that needs a warm-up).
