import { DEMO, useOrbit } from './store';
import { deleteReading, loadAll, saveReading, saveSettings } from './db';
import { unsyncReading } from '../health/sync';

/** Loads saved readings once, then mirrors every change to SQLite and Health Connect deletes. */
export async function startPersistence() {
  if (DEMO) return;
  const saved = await loadAll();
  if (saved) useOrbit.getState().load(saved.readings, saved.settings ? { ...useOrbit.getState().settings, ...saved.settings } : undefined);
  useOrbit.subscribe((s, prev) => {
    if (s.settings !== prev.settings) saveSettings(s.settings);
    if (s.readings === prev.readings) return;
    const before = new Map(prev.readings.map((r) => [r.id, r]));
    const now = new Set(s.readings.map((r) => r.id));
    for (const r of s.readings) if (before.get(r.id) !== r) saveReading(r);
    for (const id of before.keys())
      if (!now.has(id)) {
        deleteReading(id);
        if (before.get(id)?.sync === 'synced') unsyncReading(id);
      }
  });
}
