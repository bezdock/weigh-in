// Builds src/theme/system.ts from DesignHub's design/ folder.
// DesignHub's own build writes CSS variables and a tokens.ts of var() strings, which React Native can't use,
// so this resolves the same W3C tokens to plain numbers and hex colours, per theme.
// `node tools/design/build-rn.mjs --check` fails when system.ts is out of date with design/.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { converter, formatHex, formatHex8, clampChroma } from 'culori';

const ROOT = new URL('../../', import.meta.url).pathname;
const DIR = join(ROOT, 'design/tokens');
const OUT = join(ROOT, 'src/theme/system.ts');
const rgb = converter('rgb');

function flatten(node, path = [], type, out = new Map()) {
  if (!node || typeof node !== 'object') return out;
  const t = node.$type ?? type;
  if ('$value' in node) { out.set(path.join('.'), { value: node.$value, type: t, description: node.$description }); return out; }
  for (const [k, v] of Object.entries(node)) if (!k.startsWith('$')) flatten(v, [...path, k], t, out);
  return out;
}
const load = (f) => flatten(JSON.parse(readFileSync(f, 'utf8')));
const base = new Map();
for (const f of readdirSync(DIR)) if (f.endsWith('.tokens.json')) for (const [k, v] of load(join(DIR, f))) base.set(k, v);
const themes = {};
for (const f of readdirSync(join(DIR, 'themes'))) themes[f.replace('.tokens.json', '')] = new Map([...base, ...load(join(DIR, 'themes', f))]);

function resolve(set, name, seen = []) {
  const t = set.get(name);
  if (!t) throw new Error(`unknown token ${name} (from ${seen.join(' > ')})`);
  if (typeof t.value === 'string' && /^\{[^}]+\}$/.test(t.value)) return resolve(set, t.value.slice(1, -1), [...seen, name]);
  if (t.type === 'typography') {
    const v = { ...t.value };
    if (typeof v.fontFamily === 'string' && v.fontFamily.startsWith('{')) v.fontFamily = resolve(set, v.fontFamily.slice(1, -1), [...seen, name]).value;
    return { ...t, value: v };
  }
  return t;
}
const camel = (s) => s.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
const hex = (v) => {
  const c = { mode: 'oklch', l: v.components[0], c: v.components[1], h: v.components[2], ...(v.alpha !== undefined ? { alpha: v.alpha } : {}) };
  const s = rgb(clampChroma(c, 'oklch'));
  return s.alpha !== undefined && s.alpha < 1 ? formatHex8(s).toUpperCase() : formatHex(s).toUpperCase();
};
const px = (d) => (d.unit === 'rem' ? d.value * 16 : d.value);

// Expo font names for each family and weight (the app loads these from @expo-google-fonts).
const FONT = {
  'Space Grotesk': { 500: 'SpaceGrotesk_500Medium', 600: 'SpaceGrotesk_600SemiBold', 700: 'SpaceGrotesk_700Bold' },
  Inter: { 400: 'Inter_400Regular', 500: 'Inter_500Medium', 600: 'Inter_600SemiBold' },
};
const fontName = (fam, w) => {
  const f = FONT[Array.isArray(fam) ? fam[0] : fam];
  if (!f?.[w]) throw new Error(`no loaded font for ${fam} ${w}`);
  return f[w];
};

const set = themes.dark ?? base;
const group = (prefix) => [...set.keys()].filter((k) => k.startsWith(`${prefix}.`));
const key = (name, prefix) => camel(name.slice(prefix.length + 1).replace(/\./g, '-'));
const dims = (prefix) => Object.fromEntries(group(prefix).map((n) => [key(n, prefix), px(resolve(set, n).value)]));
const out = {
  space: dims('space'),
  radius: dims('radius'),
  size: dims('size'),
  type: Object.fromEntries(group('type').filter((n) => resolve(set, n).type === 'typography').map((n) => {
    const v = resolve(set, n).value;
    const fs = px(v.fontSize);
    return [key(n, 'type'), { fontFamily: fontName(v.fontFamily, v.fontWeight), fontSize: fs, lineHeight: Math.round(fs * v.lineHeight), letterSpacing: px(v.letterSpacing ?? { value: 0, unit: 'px' }) }];
  })),
  font: Object.fromEntries(group('type.family').map((n) => [key(n, 'type.family'), Object.fromEntries(Object.entries(FONT[resolve(set, n).value[0]]).map(([w, f]) => [w, f]))])),
  duration: Object.fromEntries(group('motion.duration').map((n) => { const d = resolve(set, n).value; return [key(n, 'motion.duration'), d.unit === 's' ? d.value * 1000 : d.value]; })),
  ease: Object.fromEntries(group('motion.ease').map((n) => [key(n, 'motion.ease'), resolve(set, n).value])),
  colors: Object.fromEntries(Object.entries(themes).sort().map(([th, s]) => [th, Object.fromEntries([...s.keys()].filter((n) => n.startsWith('color.') && !base.has(n) || (n.startsWith('color.') && s.get(n) !== base.get(n)))
    .filter((n) => n.split('.').length === 2).sort().map((n) => [camel(n.slice(6)), hex(resolve(s, n).value)]))])),
};
const lit = (o) => JSON.stringify(o, null, 2).replace(/"([A-Za-z_][A-Za-z0-9_]*)":/g, '$1:');
const text = `// Generated from design/ by tools/design/build-rn.mjs. Do not edit: change design/ through DesignHub, then run npm run design.
${Object.entries(out).map(([k, v]) => `export const ${k} = ${lit(v)} as const;`).join('\n\n')}

export type ColorName = keyof typeof colors.dark;
`;
if (process.argv.includes('--check')) {
  const cur = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
  if (cur !== text) { console.error('src/theme/system.ts is out of date with design/: run npm run design'); process.exit(1); }
  console.log('src/theme/system.ts matches design/');
} else {
  writeFileSync(OUT, text);
  console.log(`wrote src/theme/system.ts: ${Object.keys(out.colors.dark).length} colours per theme, ${Object.keys(out.type).length} text styles`);
}
