const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  // reactnative.dev/docs/optimizing-javascript-loading: inline requires (the CLI default, stated here explicitly).
  transformer: {
    getTransformOptions: async () => ({ transform: { experimentalImportSupport: false, inlineRequires: true } }),
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
