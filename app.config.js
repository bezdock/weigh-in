// Adds a static web target only for the screenshot checks (RENDER=1). The shipped app is Android only.
module.exports = ({ config }) =>
  process.env.RENDER === '1' ? { ...config, platforms: ['android', 'web'], web: { output: 'static', bundler: 'metro' } } : config;
