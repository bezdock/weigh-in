import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Nav } from '../components/parts';
import { useOrbit } from '../data/store';
import type { StoredReading } from '../data/types';
import { time } from '../features/format';
import { useUnits } from '../features/units';
import { useTheme } from '../theme/ThemeProvider';
import { font } from '../theme/tokens';
import { Icon } from '../ui/icons';
import { Button, Ground, SectionLabel, Soft, Txt, useScreenSpace } from '../ui/kit';
import { APP } from '../brand';

const DAY = 86_400_000;
// Eight seconds: long enough to notice and reach Undo, including with TalkBack or large text.
const UNDO_MS = 8000;
const dayLabel = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

/**
 * Every reading, newest first. Tap a reading to delete it; the delete waits eight seconds behind an Undo
 * before it's final. No swipe actions, so the list scrolls freely.
 */
export default function History() {
  const { t } = useTheme();
  const rs = useOrbit((s) => s.readings);
  const remove = useOrbit((s) => s.removeReading);
  const { unit, mass, w } = useUnits();
  const space = useScreenSpace();
  const [picked, setPicked] = useState<StoredReading | null>(null);
  const [pending, setPending] = useState<StoredReading | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pendingRef = useRef<StoredReading | null>(null);

  const commit = () => {
    clearTimeout(timer.current);
    if (pendingRef.current) remove(pendingRef.current.id);
    pendingRef.current = null;
    setPending(null);
  };
  // Leaving the screen makes a waiting delete final.
  useEffect(() => () => commit(), []);

  const del = (r: StoredReading) => {
    commit();
    pendingRef.current = r;
    setPending(r);
    setPicked(null);
    timer.current = setTimeout(commit, UNDO_MS);
  };
  const undo = () => {
    clearTimeout(timer.current);
    pendingRef.current = null;
    setPending(null);
  };

  const shown = rs.filter((r) => r.id !== pending?.id);
  const newest = shown.at(-1)?.measuredAt ?? Date.now();
  const startOfWeek = (() => {
    const d = new Date(newest);
    const back = (d.getDay() + 6) % 7;
    d.setHours(0, 0, 0, 0);
    return d.getTime() - back * DAY;
  })();
  const list = [...shown].reverse();
  const groups: [string, typeof list][] = [
    ['This week', list.filter((r) => r.measuredAt >= startOfWeek)],
    ['Last week', list.filter((r) => r.measuredAt < startOfWeek && r.measuredAt >= startOfWeek - 7 * DAY)],
    ['Earlier', list.filter((r) => r.measuredAt < startOfWeek - 7 * DAY)],
  ];

  return (
    <Ground pad={false}>
      <ScrollView contentContainerStyle={{ paddingTop: space.top, paddingHorizontal: 20, paddingBottom: space.tabs + (pending ? 64 : 0) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, marginTop: 8, gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Txt v="headline" style={{ fontSize: 24, lineHeight: 30 }}>History</Txt>
            <Txt v="label" c="muted" style={{ fontFamily: font.body }}>{shown.length} readings</Txt>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Add a reading" onPress={() => router.push('/weigh')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, paddingHorizontal: 14, borderRadius: 24, backgroundColor: t.seg, opacity: pressed ? 0.7 : 1 })}>
            <Icon name="plus" color={t.ink} size={18} stroke={2.2} />
            <Txt v="label" style={{ fontFamily: font.bodySemi, fontSize: 14 }}>Add</Txt>
          </Pressable>
        </View>
        {groups.filter(([, g]) => g.length).map(([label, g]) => (
          <View key={label}>
            <SectionLabel>{label}</SectionLabel>
            <Soft style={{ paddingHorizontal: 16 }}>
              {g.map((r, i) => {
                return (
                  <Pressable
                    key={r.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${dayLabel(r.measuredAt)}, ${time(r.measuredAt)}, ${w(r.weightKg)} ${unit}`}
                    accessibilityHint="Opens the reading, where you can delete it"
                    onPress={() => setPicked(r)}
                    style={({ pressed }) => ({ minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderTopColor: t.track, opacity: pressed ? 0.6 : 1 })}
                  >
                    <Txt numberOfLines={1} style={{ flex: 1 }}>
                      {dayLabel(r.measuredAt)}, {time(r.measuredAt)}
                    </Txt>
                    <Txt v="title" style={{ fontSize: 17 }}>
                      {w(r.weightKg)}
                      <Txt v="caption" c="muted"> {unit}</Txt>
                    </Txt>
                  </Pressable>
                );
              })}
            </Soft>
          </View>
        ))}
        <Txt v="label" c="muted" style={{ marginTop: 14, fontFamily: font.body }}>
          Tap a reading to delete it. Add is for a reading the scale missed.
        </Txt>
      </ScrollView>
      {pending && <UndoBar text={`Deleted ${dayLabel(pending.measuredAt)}, ${time(pending.measuredAt)}`} onUndo={undo} />}
      <Nav active="history" />
      <ReadingSheet reading={picked} onClose={() => setPicked(null)} onDelete={del} />
    </Ground>
  );
}

/** The reading's details with Delete, as a sheet from the bottom. */
function ReadingSheet({ reading, onClose, onDelete }: { reading: StoredReading | null; onClose: () => void; onDelete: (r: StoredReading) => void }) {
  const { t } = useTheme();
  const insets = useSafeAreaInsets();
  const { unit, w } = useUnits();
  const r = reading;
  return (
    <Modal visible={!!r} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' }} />
      {r && (
        <View style={{ backgroundColor: t.navSolid, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 10, paddingBottom: insets.bottom + 20 }}>
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: t.track, marginBottom: 16 }} />
          <Txt v="label" c="muted" style={{ fontFamily: font.body }}>
            {new Date(r.measuredAt).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}, {time(r.measuredAt)}
          </Txt>
          <Txt v="headline" style={{ marginTop: 4 }}>
            {w(r.weightKg)}
            <Txt v="title" c="muted"> {unit}</Txt>
          </Txt>
          <Txt c="ink2" style={{ marginTop: 6, fontSize: 14 }}>
            {[r.comp.fatPercent !== undefined && `Body fat ${r.comp.fatPercent.toFixed(1)} %`, r.comp.muscleKg !== undefined && `Muscle ${w(r.comp.muscleKg)} ${unit}`, r.source === 'background' && `Added while ${APP} was closed`].filter(Boolean).join(' · ') || 'Weight only'}
          </Txt>
          <View style={{ gap: 8, marginTop: 20 }}>
            <Button kind="danger" label="Delete reading" icon={<Icon name="trash" color={t.dangerink} size={18} stroke={2.2} />} onPress={() => onDelete(r)} />
            <Button kind="text" label="Cancel" onPress={onClose} />
          </View>
        </View>
      )}
    </Modal>
  );
}

/** Shown above the tab bar for eight seconds after a delete. */
function UndoBar({ text, onUndo }: { text: string; onUndo: () => void }) {
  const { t } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View testID="overlay-undo" style={{ position: 'absolute', left: 24, right: 24, bottom: insets.bottom + 24 + 72 + 12 }} accessibilityLiveRegion="polite">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingLeft: 16, paddingRight: 6, borderRadius: 26, backgroundColor: t.tipbg }}>
        <Txt numberOfLines={1} style={{ flex: 1, color: t.tipink, fontSize: 14 }}>{text}</Txt>
        <Pressable accessibilityRole="button" onPress={onUndo} style={{ height: 40, paddingHorizontal: 16, borderRadius: 20, justifyContent: 'center' }}>
          <Txt style={{ color: t.tipink, fontFamily: font.bodySemi }}>Undo</Txt>
        </Pressable>
      </View>
    </View>
  );
}
