export function toHex(bytes: ArrayLike<number>): string {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += (bytes[i] & 0xff).toString(16).padStart(2, '0');
  return s;
}

export function fromHex(hex: string): Uint8Array {
  const clean = hex.replace(/[^0-9a-f]/gi, '');
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function u16le(b: Uint8Array, i: number): number {
  return (b[i] & 0xff) | ((b[i + 1] & 0xff) << 8);
}

/** XOR of bytes [0, end). */
export function xorSum(b: Uint8Array, end: number): number {
  let x = 0;
  for (let i = 0; i < end; i++) x ^= b[i];
  return x & 0xff;
}

/** Normalise 16-bit or 128-bit UUID strings to lower-case 128-bit form. */
export function fullUuid(u: string): string {
  const s = u.toLowerCase();
  if (/^[0-9a-f]{4}$/.test(s)) return `0000${s}-0000-1000-8000-00805f9b34fb`;
  return s;
}
