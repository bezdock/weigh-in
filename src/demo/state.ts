import { create } from 'zustand';

/** Screens the demo can force, for trying the designed error states. Not saved: they reset on restart. */
interface DemoState {
  bluetoothOff: boolean;
  scaleMissing: boolean;
  set(p: Partial<Pick<DemoState, 'bluetoothOff' | 'scaleMissing'>>): void;
}

export const useDemo = create<DemoState>((set) => ({
  bluetoothOff: false,
  scaleMissing: false,
  set: (p) => set(p),
}));
