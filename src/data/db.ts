import { Platform } from 'react-native';
import type { Settings, StoredReading } from './types';

type DB = import('expo-sqlite').SQLiteDatabase;
let db: Promise<DB | null> | undefined;

/** Readings live in one table; settings as one JSON row. No server, nothing leaves the phone except Health Connect. */
function open(): Promise<DB | null> {
  if (db) return db;
  if (Platform.OS === 'web') return (db = Promise.resolve(null));
  db = (async () => {
    const { openDatabaseAsync } = await import('expo-sqlite');
    const d = await openDatabaseAsync('thulas.db');
    await d.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS readings (
        id TEXT PRIMARY KEY NOT NULL,
        measured_at INTEGER NOT NULL,
        weight_kg REAL NOT NULL,
        impedance_ohm REAL,
        comp TEXT NOT NULL,
        sync TEXT NOT NULL,
        source TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS readings_time ON readings (measured_at);
      CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY NOT NULL, v TEXT NOT NULL);
    `);
    return d;
  })().catch(() => null);
  return db;
}

interface Row {
  id: string;
  measured_at: number;
  weight_kg: number;
  impedance_ohm: number | null;
  comp: string;
  sync: StoredReading['sync'];
  source: StoredReading['source'];
}

export async function loadAll(): Promise<{ readings: StoredReading[]; settings?: Settings } | null> {
  const d = await open();
  if (!d) return null;
  const rows = await d.getAllAsync<Row>('SELECT * FROM readings ORDER BY measured_at');
  const kv = await d.getFirstAsync<{ v: string }>('SELECT v FROM kv WHERE k = ?', 'settings');
  return {
    readings: rows.map((r) => ({ id: r.id, measuredAt: r.measured_at, weightKg: r.weight_kg, impedanceOhm: r.impedance_ohm ?? undefined, comp: JSON.parse(r.comp), sync: r.sync, source: r.source })),
    settings: kv ? JSON.parse(kv.v) : undefined,
  };
}

export async function saveReading(r: StoredReading) {
  const d = await open();
  await d?.runAsync(
    'INSERT OR REPLACE INTO readings (id, measured_at, weight_kg, impedance_ohm, comp, sync, source) VALUES (?, ?, ?, ?, ?, ?, ?)',
    r.id, r.measuredAt, r.weightKg, r.impedanceOhm ?? null, JSON.stringify(r.comp), r.sync, r.source,
  );
}

export async function deleteReading(id: string) {
  const d = await open();
  await d?.runAsync('DELETE FROM readings WHERE id = ?', id);
}

export async function saveSettings(s: Settings) {
  const d = await open();
  await d?.runAsync('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', 'settings', JSON.stringify(s));
}
