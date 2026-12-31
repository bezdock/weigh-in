// Renders a page of the preview export (npm run screens) with satori (Yoga, the same layout engine React Native uses) to PNG.
// usage: node render.mjs <exportRoot> <page.html> <out.png>
import fs from 'node:fs';
import path from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { parseDocument } from 'htmlparser2';
import pngjs from 'pngjs';

const [root, page, out, hArg] = process.argv.slice(2);
const H = Number(hArg || 844);
const html = fs.readFileSync(path.join(root, page), 'utf8');
const doc = parseDocument(html, { lowerCaseAttributeNames: false, recognizeSelfClosing: true });

const css = {};
const fonts = [];
const walkAll = (n, f) => { f(n); (n.children || []).forEach((c) => walkAll(c, f)); };
walkAll(doc, (n) => {
  if (n.name === 'style') {
    const text = (n.children || []).map((c) => c.data || '').join('');
    for (const m of text.matchAll(/\.([A-Za-z0-9_-]+)\{([^}]*)\}/g)) css[m[1]] = { ...(css[m[1]] || {}), ...decls(m[2]) };
    for (const m of text.matchAll(/@font-face\{font-family:"([^"]+)";src:url\("([^"]+)"\)\}/g)) {
      fonts.push({ name: m[1], data: fs.readFileSync(path.join(root, m[2])), weight: 400, style: 'normal' });
    }
  }
});

function decls(s) {
  const o = {};
  for (const part of s.split(';')) {
    const i = part.indexOf(':');
    if (i > 0) o[part.slice(0, i).trim().toLowerCase()] = part.slice(i + 1).trim();
  }
  return o;
}
const camel = (k) => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const DROP = new Set(['font', 'list-style', 'text-decoration', 'cursor', 'pointer-events', 'z-index', 'user-select', '-webkit-tap-highlight-color', 'touch-action', 'outline', 'appearance', '-moz-appearance', '-webkit-appearance', 'resize', 'visibility', 'transition-property', 'transition-duration', 'scroll-snap-type', 'overscroll-behavior', 'will-change', 'contain', 'text-align', 'unicode-bidi', 'direction', 'word-wrap', 'text-overflow', 'font-variant', 'font-feature-settings', 'align-content', '-webkit-overflow-scrolling', 'scrollbar-width', 'font-variant-numeric']);

function styleOf(n) {
  let s = {};
  for (const c of (n.attribs?.class || '').split(/\s+/)) if (css[c]) s = { ...s, ...css[c] };
  s = { ...s, ...decls(n.attribs?.style || '') };
  const o = {};
  for (const [k, v] of Object.entries(s)) {
    if (DROP.has(k) || v === '' || k.startsWith('-')) continue;
    if (k === 'text-align' ) { o.textAlign = v === 'start' ? 'left' : v; continue; }
    if (k === 'overflow' || k === 'overflow-x' || k === 'overflow-y') { o.overflow = v === 'visible' ? 'visible' : 'hidden'; continue; }
    if (k === 'display') { o.display = v === 'none' ? 'none' : v === 'contents' ? 'contents' : 'flex'; continue; }
    if (k === 'flex') { const p = v.split(/\s+/); o.flexGrow = Number(p[0]); o.flexShrink = p[1] !== undefined ? Number(p[1]) : 1; o.flexBasis = p[2] ?? '0%'; if (v === '1') o.flexBasis = '0%'; continue; }
    if (k === 'border') { if (/solid/.test(v)) o.__solid = true; continue; }
    if (k === 'background-color' && /^rgba\(0,\s*0,\s*0,\s*0(\.0+)?\)$/.test(v)) continue;
    if (k === 'transform' && /^translate[XY]?\(0(px)?\)$/.test(v)) continue;
    if (k === 'transform' && v.includes('rotate')) { o.transform = v; continue; }
    o[camel(k)] = v;
  }
  for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
    if (o.__solid && o[`border${side}Width`] !== undefined && !o[`border${side}Style`]) o[`border${side}Style`] = 'solid';
    if (o[`border${side}Width`] !== undefined && parseFloat(o[`border${side}Width`]) === 0) { delete o[`border${side}Width`]; delete o[`border${side}Color`]; delete o[`border${side}Style`]; }
  }
  delete o.__solid;
  // text-align survives on text
  const ta = s['text-align'];
  if (ta && ta !== 'start' && ta !== 'inherit') o.textAlign = ta;
  if (s['font-variant']?.includes('tabular')) o.fontVariantNumeric = 'tabular-nums';
  return o;
}

const isText = (n) => /css-146c3p1|css-1jxf684/.test(n.attribs?.class || '') || (n.attribs?.dir === 'auto');

function svgString(n) {
  const attrs = Object.entries(n.attribs || {}).filter(([k]) => k !== 'class' && k !== 'style').map(([k, v]) => ` ${k}="${v}"`).join('');
  return `<${n.name}${attrs}>${(n.children || []).map((c) => (c.type === 'text' ? c.data : svgString(c))).join('')}</${n.name}>`;
}

function convert(n, parentText = false) {
  if (n.type === 'text') {
    const t = n.data.replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, '\u00a0');
    return t;
  }
  if (n.type !== 'tag') return null;
  if (['script', 'style', 'head', 'meta', 'link', 'title', 'noscript'].includes(n.name)) return null;
  const st = styleOf(n);
  if (st.display === 'none' || st.opacity === '0') return null;
  // Clipping only matters for rounded or sized boxes here; unsized clip layers (swipe rows) trip resvg.
  if (st.overflow === 'hidden' && !st.width && !st.height && !st.borderTopLeftRadius && !st.flexGrow) delete st.overflow;
  if (st.display === 'contents') return (n.children || []).flatMap((c) => [].concat(convert(c, parentText) ?? []));
  if (n.name === 'svg') {
    let w = n.attribs.width, h = n.attribs.height;
    const extra = !w && !n.attribs.viewBox ? { width: '390', height: '844' } : {};
    const s = svgString({ ...n, attribs: { xmlns: 'http://www.w3.org/2000/svg', ...n.attribs, ...extra } });
    const style = { ...st };
    if (style.position === 'absolute' && !w) { style.width = '100%'; style.height = '100%'; }
    if (w && !String(w).includes('%')) style.width = Number(w);
    if (h && !String(h).includes('%')) style.height = Number(h);
    return { type: 'img', props: { src: 'data:image/svg+xml;base64,' + Buffer.from(s).toString('base64'), style } };
  }
  if (n.name === 'input' || n.name === 'textarea') {
    const v = n.attribs.value || n.attribs.placeholder || '';
    return { type: 'div', props: { style: { ...st, display: 'flex', color: n.attribs.value ? st.color : '#888' }, children: v } };
  }
  const text = isText(n);
  const kids = (n.children || []).flatMap((c) => [].concat(convert(c, text || parentText) ?? [])).filter((c) => c !== null && c !== '');
  if (text) {
    // Satori lays text out in a flex box; nested text becomes inline spans.
    const children = kids.map((k) => (typeof k === 'string' ? k : { ...k, type: 'span', props: { ...k.props, style: { ...k.props.style, display: undefined, flexGrow: undefined } } }));
    if (parentText) return { type: 'span', props: { style: st, children } };
    const jc = st.textAlign === 'center' ? 'center' : st.textAlign === 'right' ? 'flex-end' : undefined;
    const short = children.some((k) => typeof k !== 'string') && children.map((k) => (typeof k === 'string' ? k : String(k.props.children ?? ''))).join('').length < 40;
    if (short) {
      // Short mixed text ("72.4" + " kg"): lay the pieces out as a baseline-aligned row, which is how it reads on the phone.
      const nb = (x) => (typeof x === 'string' ? x.replace(/^ /, '\u00a0').replace(/ $/, '\u00a0') : x);
      const pieces = children.map((k) => (typeof k === 'string' ? { type: 'div', props: { style: { display: 'flex' }, children: nb(k) } } : { ...k, type: 'div', props: { ...k.props, style: { ...k.props.style, display: 'flex', whiteSpace: undefined }, children: [].concat(k.props.children).map(nb) } }));
      const jc0 = st.textAlign === 'center' ? 'center' : st.textAlign === 'right' ? 'flex-end' : undefined;
      return { type: 'div', props: { style: { flexShrink: 0, ...st, display: 'flex', flexDirection: 'row', alignItems: 'baseline', ...(jc0 ? { justifyContent: jc0 } : {}) }, children: pieces } };
    }
    return { type: 'div', props: { style: { flexShrink: 0, flexWrap: short ? 'nowrap' : 'wrap', alignItems: 'baseline', ...(jc ? { justifyContent: jc } : {}), ...st, display: 'flex' }, children } };
  }
  const visible = st.backgroundColor && !/rgba\(0,0,0,0(\.00)?\)/.test(st.backgroundColor.replace(/\s/g, ''));
  if (kids.length === 0 && !visible && !st.width && !st.height && !st.flexGrow && !(st.borderTopWidth && st.borderTopWidth !== '0px')) return null;
  const style = { display: 'flex', ...st };
  if (!style.flexDirection && n.attribs?.id !== 'root') style.flexDirection = 'column';
  return { type: 'div', props: { style, children: kids.filter((k) => typeof k !== 'string' || k.trim()) } };
}

let rootNode;
walkAll(doc, (n) => { if (n.attribs?.id === 'root') rootNode = n; });
const tree = convert(rootNode);
tree.props.style = { ...tree.props.style, width: 390, height: H, display: 'flex', flexDirection: 'row' };
let svg;
try { svg = await satori(tree, { width: 390, height: H + 1200, fonts, embedFont: true }); } catch (e) { console.error("SATORI:", e.message); process.exit(1); }
// resvg aborts on zero-size masks and clips (empty swipe-action layers); give them a hairline size.
svg = svg.replace(/(<(?:mask|clipPath|rect)[^>]*?) width="0"/g, '$1 width="0.01"').replace(/(<(?:mask|clipPath|rect)[^>]*?) height="0"/g, '$1 height="0.01"');
if (process.env.SVGOUT) fs.writeFileSync(process.env.SVGOUT, svg);
// The canvas is drawn taller than the screen so scrolled-away rows keep a non-empty clip, then cropped.
const full = new Resvg(svg, { fitTo: { mode: 'width', value: 585 } }).render();
const { PNG } = pngjs;
let png = full.asPng();
if (PNG) {
  const img = PNG.sync.read(png);
  const h = Math.round(H * 1.5);
  const out = new PNG({ width: img.width, height: h });
  img.data.copy(out.data, 0, 0, img.width * h * 4);
  png = PNG.sync.write(out);
}
fs.writeFileSync(out, png);
console.log(out);
