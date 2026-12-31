const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
const NATIVE_ONLY = ['react-native-ble-manager', 'react-native-health-connect'];
const stub = path.resolve(__dirname, 'tools/web-stubs/native.js');

// The web target only exists for screenshot checks, so native-only packages resolve to a no-op there.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && NATIVE_ONLY.includes(moduleName)) return { type: 'sourceFile', filePath: stub };
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
