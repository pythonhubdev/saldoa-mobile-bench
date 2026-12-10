module.exports = {
  presets: ['module:@react-native/babel-preset'],
  // React Compiler, as Expo's performance guide recommends. It has to run first.
  plugins: ['babel-plugin-react-compiler'],
};
