import { useOrbit } from '../data/store';
import { yourScale } from '../scale/drivers/yourScale';
import { applyEvents, clearLive, onConnected, saveFromScale } from '../scale/feed';
import { xorSum } from '../scale/hex';

/**
 * The demo's pretend scale. It builds the same Bluetooth packets the real scale sends and pushes them
 * through the real driver, so the weight counts up, settles, measures and saves exactly as it would.
 */
let running = false;
export const isStepping = () => running;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function pkt(bytes: number[]): Uint8Array {
  const b = new Uint8Array([...bytes, 0]);
  b[b.length - 1] = xorSum(b, b.length - 1);
  return b;
}
const weightPkt = (kg: number, status: number) => {
  const raw = Math.round(kg * 100);
  return pkt([0xcf, 0x00, 0x00, raw & 0xff, raw >> 8, 0, 0, 0, 0, status]);
};
const impedancePkt = (ohm: number) => pkt([0xbe, 0x00, 0x33, 0x0b, 0xc5, 0x0b, ohm & 0xff, ohm >> 8, 0x58, 0x0b, 0x6c, 0x0a]);

/** Next weight: a small step from the last reading, so trends look like a real person. */
export function nextWeight(last?: number) {
  const base = last ?? 72.4;
  const step = Math.round((Math.random() * 0.7 - 0.4) * 10) / 10;
  return Math.min(180, Math.max(35, Math.round((base + step) * 10) / 10));
}

export async function stepOn({ bodyComposition = true, weightKg }: { bodyComposition?: boolean; weightKg?: number } = {}) {
  if (running) return false;
  running = true;
  try {
    const st = useOrbit.getState();
    const last = st.readings.at(-1);
    const target = weightKg ?? nextWeight(last?.weightKg);
    const ohm = Math.round((last?.impedanceOhm ?? 482) + (Math.random() * 6 - 3));
    const s = yourScale.session();
    const feed = (p: Uint8Array) => applyEvents(s.push(p, Date.now()));
    await wait(600);
    onConnected();
    // Settling: the number counts up and wobbles before it holds still.
    for (const f of [0.22, 0.48, 0.71, 0.88, 0.96, 1.012, 0.994, 1.004]) {
      feed(weightPkt(target * f, 0x01));
      await wait(220);
    }
    if (!bodyComposition) {
      const r = feed(weightPkt(target, 0x00));
      await wait(700);
      if (r) saveFromScale(r);
      return true;
    }
    // Weight locked in; the body measurement runs through the feet.
    for (let i = 0; i < 9; i++) {
      feed(weightPkt(target, 0x08));
      await wait(300);
    }
    feed(impedancePkt(ohm));
    await wait(500);
    let done = null;
    for (let i = 0; i < 4 && !done; i++) {
      done = feed(new Uint8Array(17).fill(0xdf));
      await wait(250);
    }
    if (done) saveFromScale(done);
    else clearLive();
    return !!done;
  } finally {
    running = false;
  }
}
