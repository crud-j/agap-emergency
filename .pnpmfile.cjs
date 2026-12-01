// react-native-worklets uses @babel/traverse in its Babel plugin at runtime
// but doesn't declare it as a dependency. This hook injects it so pnpm links
// @babel/traverse into worklets' isolated node_modules, making it resolvable
// from Metro's transform worker threads.
function readPackage(pkg) {
  if (pkg.name === 'react-native-worklets') {
    pkg.dependencies = {
      ...pkg.dependencies,
      '@babel/traverse': '*',
    };
  }
  return pkg;
}

module.exports = {
  hooks: {
    readPackage,
  },
};
