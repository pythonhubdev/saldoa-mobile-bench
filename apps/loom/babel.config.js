module.exports = {
  // React Compiler, as Expo's performance guide recommends. It has to run first.
  plugins: ['babel-plugin-react-compiler', 'react-native-loom/babel'],
  presets: ['module:@react-native/babel-preset'],
};
