module.exports = {
  // React Compiler, as Expo's performance guide recommends. It has to run first.
  plugins: ['babel-plugin-react-compiler', 'react-native-loom/babel'],
  presets: ['module:@react-native/babel-preset'],
  env: {
    // reactnative.dev/docs/performance: strip console calls from the release bundle (ours and the libraries').
    // `console.info` is kept: it carries only the SALDOABENCH markers (src/App.tsx, useMark).
    production: { plugins: [['transform-remove-console', { exclude: ['info'] }]] },
  },
};
