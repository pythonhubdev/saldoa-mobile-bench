// tsrs (like tsc) does not read Octane's .tsrx dialect: it checks every other file, and sees App.tsrx through this
// declaration. App.tsrx itself is compiled (and its syntax checked) by Octane's compiler at build time.
declare module '*.tsrx' {
  const App: () => unknown
  export default App
}
