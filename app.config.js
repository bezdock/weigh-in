// The app's name and ID come from brand.json, the one place to change them.
// APP_VARIANT=demo builds the demo app: its own app ID and name, so it installs beside the real app and keeps
// its own data, and EXPO_PUBLIC_VARIANT=demo switches on the pretend scale (see src/demo).
// RENDER=1 adds a static web target only for the screenshot checks. The shipped app is Android only.
const brand = require('./brand.json');

module.exports = ({ config }) => {
  const demo = process.env.APP_VARIANT === 'demo';
  const id = demo ? `${brand.package}.demo` : brand.package;
  let c = {
    ...config,
    name: demo ? brand.demoName : brand.name,
    scheme: demo ? `${brand.scheme}demo` : brand.scheme,
    android: { ...config.android, package: id },
    ios: {
      ...config.ios,
      bundleIdentifier: id,
      infoPlist: { ...config.ios.infoPlist, NSBluetoothAlwaysUsageDescription: `${brand.name} reads your weight from your scale over Bluetooth.` },
    },
  };
  if (process.env.RENDER === '1') c = { ...c, platforms: ['android', 'web'], web: { output: 'static', bundler: 'metro', favicon: './assets/images/favicon.png' } };
  return c;
};
