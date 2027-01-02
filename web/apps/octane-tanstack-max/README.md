# Saldoa benchmark app: Octane on TanStack Start, max (web)

`../tanstack-max` written for Octane (`.tsrx`) through Octane's TanStack Start, Router and Virtual bindings, with the same build
settings: Vite+ core, modern target, Lightning CSS, CSS inside the prerendered page, font subset.

Measured in run 9 as `octane-tsrx-max`, and restored for run 11 from git (cd6ebfa) to compare with `../octane-app-max`, the same
app code on Octane's own app layer. octane 0.46.1, @octanejs/tanstack-start 0.2.46.

Build: `bun install --frozen-lockfile && bun run build`, then copy `dist/client/` to `web/builds/octane-tanstack-max/`.
