import { pluginReactLynx } from '@lynx-js/react-rsbuild-plugin';
import { defineConfig } from '@lynx-js/rspeedy';

export default defineConfig({
  source: { entry: { main: './src/index.tsx' } },
  plugins: [
    pluginReactLynx({
      // Flex by default (the screens are written in flexbox, like the other apps).
      defaultDisplayLinear: false,
      // https://lynxjs.org/guide/performance/analysis-performance/analysis-bundle-size: merge duplicate strings
      // shared by the main-thread and background layers, and minify away unused code in both layers.
      extractStr: true,
      optimizeBundleSize: true,
      // React Compiler is not enabled (experimental). IFR: the first screen renders on the main thread at once.
      firstScreenSyncTiming: 'immediately',
    }),
  ],
  output: { filenameHash: false },
  performance: { removeConsole: true },
});
