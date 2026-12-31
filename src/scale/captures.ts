import { fromHex, fullUuid } from './hex.ts';
import type { Reading, ScaleDriver } from './types.ts';

export interface CaptureLine {
  t: number;
  source: string;
  address: string;
  packets: { t: number; char: string; hex: string }[];
}

/** Turns the native worker's capture file into readings, skipping ones at or before `after`. */
export function readingsFromCaptures(jsonl: string, driver: ScaleDriver, after: number): Reading[] {
  const out: Reading[] = [];
  for (const line of jsonl.split('\n')) {
    if (!line.trim()) continue;
    let c: CaptureLine;
    try {
      c = JSON.parse(line);
    } catch {
      continue;
    }
    if (c.t <= after) continue;
    const s = driver.session();
    let got: Reading | null = null;
    for (const p of c.packets) {
      if (fullUuid(p.char) !== driver.notify) continue;
      for (const ev of s.push(fromHex(p.hex), p.t)) if (ev.kind === 'done') got = ev.reading;
    }
    got = got ?? s.finish(c.t);
    if (got) out.push(got);
  }
  return out;
}
