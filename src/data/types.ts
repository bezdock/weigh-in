import type { BmiScale, Composition, Profile } from '../body/composition.ts';

export interface StoredReading {
  id: string;
  measuredAt: number;
  weightKg: number;
  impedanceOhm?: number;
  comp: Composition;
  /** 'synced' once Health Connect has it, 'pending' while queued, 'off' when sync is off. */
  sync: 'synced' | 'pending' | 'off';
  source: 'open' | 'background' | 'manual';
}

export type AutoState = 'listening' | 'off' | 'unsupported';

export interface Settings {
  profile: Profile;
  goalKg?: number;
  /** Weight when the goal was set, where the goal ring starts. Unset until there is a reading. */
  goalFromKg?: number;
  goalSetAt?: number;
  /** Which BMI ranges to use. Default 'asian'. */
  bmiScale?: BmiScale;
  unit: 'kg' | 'lb';
  autoAdd: boolean;
  scaleId?: string;
  onboarded: boolean;
  /** Demo app only: send pretend readings to Health Connect. Off unless turned on in the demo panel. */
  demoHealth?: boolean;
}
