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
import { font, motion, radius, size, space, type } from '../theme/tokens';
import { Icon } from '../ui/icons';
import { Button, Ground, SectionLabel, Soft, Txt, useScreenSpace } from '../ui/kit';
import { APP } from '../brand';

const DAY = 86_400_000;
// Eight seconds: long enough to notice and reach Undo, including with TalkBack or large text.
const UNDO_MS = motion.undoHold;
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
  const screen = useScreenSpace();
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
      <ScrollView contentContainerStyle={{ paddingTop: screen.top, paddingHorizontal: space.screen, paddingBottom: screen.tabs + (pending ? size[16] : 0) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: size.touch, marginTop: space[2], gap: space[3] }}>
          <View style={{ flex: 1 }}>
            <Txt v="headline" style={{ ...type.metric }}>History</Txt>
            <Txt v="label" c="muted" style={{ fontFamily: font.body }}>{shown.length} readings</Txt>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Add a reading" onPress={() => router.push('/weigh')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: size.touch, paddingHorizontal: space[4], borderRadius: radius.full, backgroundColor: t.seg, opacity: pressed ? 0.7 : 1 })}>
            <Icon name="plus" color={t.ink} size={18} stroke={2.2} />
            <Txt v="label" style={{ ...type.body, fontFamily: font.bodySemi }}>Add</Txt>
          </Pressable>
        </View>
        {groups.filter(([, g]) => g.length).map(([label, g]) => (
          <View key={label}>
            <SectionLabel>{label}</SectionLabel>
            <Soft style={{ paddingHorizontal: space[4] }}>
              {g.map((r, i) => {
                return (
                  <Pressable
                    key={r.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${dayLabel(r.measuredAt)}, ${time(r.measuredAt)}, ${w(r.weightKg)} ${unit}`}
                    accessibilityHint="Opens the reading, where you can delete it"
                    onPress={() => setPicked(r)}
                    style={({ pressed }) => ({ minHeight: size.row, flexDirection: 'row', alignItems: 'center', gap: space[3], borderTopWidth: i ? 1 : 0, borderTopColor: t.track, opacity: pressed ? 0.6 : 1 })}
                  >
                    <Txt numberOfLines={1} style={{ flex: 1 }}>
                      {dayLabel(r.measuredAt)}, {time(r.measuredAt)}
                    </Txt>
                    <Txt v="title" style={{ ...type.subtitle }}>
                      {w(r.weightKg)}
                      <Txt v="caption" c="muted"> {unit}</Txt>
                    </Txt>
                  </Pressable>
                );
              })}
            </Soft>
          </View>
        ))}
        <Txt v="label" c="muted" style={{ marginTop: space[4], fontFamily: font.body }}>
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
      <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1, backgroundColor: t.scrim }} />
      {r && (
        <View style={{ backgroundColor: t.navSolid, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, paddingHorizontal: space[6], paddingTop: space[3], paddingBottom: insets.bottom + space[5] }}>
          <View style={{ alignSelf: 'center', width: size.tile, height: 4, borderRadius: radius.full, backgroundColor: t.track, marginBottom: space[4] }} />
          <Txt v="label" c="muted" style={{ fontFamily: font.body }}>
            {new Date(r.measuredAt).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}, {time(r.measuredAt)}
          </Txt>
          <Txt v="headline" style={{ marginTop: space[1] }}>
            {w(r.weightKg)}
            <Txt v="title" c="muted"> {unit}</Txt>
          </Txt>
          <Txt c="ink2" style={{ ...type.body, marginTop: space[2] }}>
            {[r.comp.fatPercent !== undefined && `Body fat ${r.comp.fatPercent.toFixed(1)} %`, r.comp.muscleKg !== undefined && `Muscle ${w(r.comp.muscleKg)} ${unit}`, r.source === 'background' && `Added while ${APP} was closed`].filter(Boolean).join(' · ') || 'Weight only'}
          </Txt>
          <View style={{ gap: space[2], marginTop: space[5] }}>
            <Button kind="danger" label="Delete reading" icon={<Icon name="trash" color={t.onDanger} size={18} stroke={2.2} />} onPress={() => onDelete(r)} />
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
    <View testID="overlay-undo" style={{ position: 'absolute', left: space.section, right: space.section, bottom: insets.bottom + space.section + size.tabBar + space.stack }} accessibilityLiveRegion="polite">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: size.row, paddingLeft: space[4], paddingRight: space[2], borderRadius: radius.full, backgroundColor: t.tipBg }}>
        <Txt numberOfLines={1} style={{ ...type.body, flex: 1, color: t.tipInk }}>{text}</Txt>
        <Pressable accessibilityRole="button" onPress={onUndo} style={{ height: size.tile, paddingHorizontal: space[4], borderRadius: radius.full, justifyContent: 'center' }}>
          <Txt style={{ color: t.tipInk, fontFamily: font.bodySemi }}>Undo</Txt>
        </Pressable>
      </View>
    </View>
  );
}
