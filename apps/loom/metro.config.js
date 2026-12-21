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

const {withLoom} = require('react-native-loom/integration/metro'); // react-native-loom
module.exports = withLoom(mergeConfig(getDefaultConfig(__dirname), config), __dirname);
