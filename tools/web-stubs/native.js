// Stand-in for native-only packages in the screenshot web build. Every call does nothing.
const noop = () => Promise.resolve();
const sub = () => ({ remove() {} });
const handler = { get: (_, k) => (k === '__esModule' ? true : k.startsWith('on') ? sub : noop) };
const stub = new Proxy({}, handler);
module.exports = new Proxy({ default: stub }, handler);
