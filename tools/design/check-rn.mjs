// Flags hand-typed style values in React Native code: spacing, font sizes, line heights, letter spacing,
// radii, control sizes, durations and colours must come from the design system (src/theme/tokens.ts).
// DesignHub's own `check` looks for CSS units (16px, 1rem), so it can't see React Native's unitless numbers.
// Same escape hatch as DesignHub, with a reason required:
//   // designhub-ignore-next-line[hardcoded-size]: drawn to match the ring's geometry
// Usage: node tools/design/check-rn.mjs [files...]   (default: every .tsx/.ts under src/ except src/theme)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('../../', import.meta.url).pathname;
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = (process.argv.slice(2).length ? process.argv.slice(2).map((f) => join(ROOT, f)) : walk(join(ROOT, 'src')))
  .filter((f) => /\.tsx?$/.test(f) && !f.includes('/src/theme/') && !f.endsWith('.test.ts'));

// Each rule reads the whole value after the property name (up to , or }), so `height: cond ? 56 : 52` and
// `top: insets.top + 18` are caught too. Numbers inside [...] are token keys (space[3]) and are fine.
const VALUE = String.raw`\s*:\s*([^,{}\n]+)`;
const RULES = [
  { rule: 'hardcoded-spacing', re: new RegExp(String.raw`\b((?:padding|margin)(?:Top|Bottom|Left|Right|Horizontal|Vertical)?|gap|rowGap|columnGap)` + VALUE, 'g'), min: 2, fix: 'use space.* (space.inset, space.stack, space[n])' },
  { rule: 'hardcoded-font-size', re: new RegExp(String.raw`\b(fontSize)` + VALUE, 'g'), min: 1, fix: 'use a text style: <Txt v="..."> or ...type.body' },
  { rule: 'hardcoded-line-height', re: new RegExp(String.raw`\b(lineHeight)` + VALUE, 'g'), min: 1, fix: 'line height comes with the text style' },
  { rule: 'hardcoded-letter-spacing', re: new RegExp(String.raw`\b(letterSpacing)` + VALUE, 'g'), min: 0.01, fix: 'letter spacing comes with the text style' },
  { rule: 'hardcoded-radius', re: new RegExp(String.raw`\b(border(?:TopLeft|TopRight|BottomLeft|BottomRight)?Radius)` + VALUE, 'g'), min: 1, fix: 'use radius.*' },
  { rule: 'hardcoded-size', re: new RegExp(String.raw`\b(minHeight|maxHeight|height|minWidth|maxWidth|width)` + VALUE, 'g'), min: 24, fix: 'use size.* for controls and tiles 24 and up' },
  { rule: 'hardcoded-duration', re: /\b(duration|delay)\s*:\s*([^,{}\n]+)/g, min: 10, fix: 'use motion.*' },
];
const COLOR = /(['"`])(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))\1/g;
// bare numbers in a value, leaving out token keys like space[3], percentages and decimals below 1
const numbers = (v) => [...v.replace(/[/*]\s*\d+(?:\.\d+)?/g, '').replace(/\[[^\]]*\]/g, '').replace(/'[^']*'|`[^`]*`/g, '').matchAll(/(?<![\w./*])(\d+(?:\.\d+)?)(?![\w.%])/g)].map((m) => Number(m[1]));
const IGN = /designhub-ignore(-next-line|-file)?(?:\[([\w,-]+)\])?(?::\s*(\S.*?))?\s*(?:\*\/\s*\}?)?\s*$/;
let errors = 0;
for (const f of files) {
  const text = readFileSync(f, 'utf8');
  const lines = text.split('\n');
  const head = lines.slice(0, 3).join('\n').match(/designhub-ignore-file:\s*(\S.*)/);
  if (head) continue;
  const skip = new Map();
  lines.forEach((l, i) => { const m = l.includes('designhub-ignore') && IGN.exec(l.slice(l.indexOf('designhub-ignore'))); if (m) {
    if (!m[3] || m[3].length < 3) { console.log(`${relative(ROOT, f)}:${i + 1} ignore-reason: designhub-ignore needs a reason`); errors++; return; }
    skip.set(m[1] === '-next-line' ? i + 2 : i + 1, m[2] ? m[2].split(',') : null); } });
  lines.forEach((l, i) => {
    if (/^\s*(\/\/|\*)/.test(l)) return;
    const report = (rule, what, fix) => {
      const sk = skip.get(i + 1);
      if (skip.has(i + 1) && (!sk || sk.includes(rule))) return;
      console.log(`${relative(ROOT, f)}:${i + 1} ${rule}: ${what} -> ${fix}`); errors++;
    };
    for (const r of RULES) for (const m of l.matchAll(r.re)) {
      const bad = numbers(m[2]).filter((v) => Math.abs(v) >= r.min);
      if (bad.length) report(r.rule, `${m[1]}: ${m[2].trim()}`, r.fix);
    }
    for (const m of l.matchAll(COLOR)) report('hardcoded-color', m[2], 'use a theme colour: t.ink, t.accent ...');
  });
}
console.log(`${errors} hand-typed values`);
process.exit(errors ? 1 : 0);
