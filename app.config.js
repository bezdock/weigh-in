// RENDER=1 adds a static web target only for the screenshot checks. The shipped app is Android only.
// APP_VARIANT=demo builds Orbit Demo: its own app ID and name, so it installs beside Orbit and keeps its
// own data, and EXPO_PUBLIC_VARIANT=demo switches on the pretend scale (see src/demo).
module.exports = ({ config }) => {
  let c = config;
  if (process.env.APP_VARIANT === 'demo') {
    c = { ...c, name: 'Orbit Demo', scheme: 'orbitdemo', android: { ...c.android, package: 'com.akhiakl.orbit.demo' }, ios: { ...c.ios, bundleIdentifier: 'com.akhiakl.orbit.demo' } };
  }
  if (process.env.RENDER === '1') c = { ...c, platforms: ['android', 'web'], web: { output: 'static', bundler: 'metro' } };
  return c;
};
