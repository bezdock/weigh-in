import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Redirect, router, type Href } from 'expo-router';
import { Toggle, TopBar } from '../components/parts';
import { useOrbit } from '../data/store';
import { addWhileClosed, clearReadings, resetScreens, seedHistory, setDemoHealth, startOver } from '../demo/actions';
import { DEMO_APP } from '../demo/flag';
import { stepOn } from '../demo/simScale';
import { useDemo } from '../demo/state';
import { removeAllOwnRecords } from '../health/sync';
import { useTheme } from '../theme/ThemeProvider';
import { font, size, space } from '../theme/tokens';
import { Button, Ground, SectionLabel, Soft, Txt, useScreenSpace } from '../ui/kit';
import { APP, INSTALLED } from '../brand';

/** The demo panel: pretend weigh-ins, sample data and the designed scenario screens. Demo app only. */
export default function DemoPanel() {
  const { t } = useTheme();
  const s = useOrbit();
  const d = useDemo();
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const screen = useScreenSpace();
  if (!DEMO_APP) return <Redirect href="/" />;

  const home = () => router.dismissTo('/');
  const go = (href: Href) => router.push(href);
  const row = (title: string, sub: string, onPress: () => void, first = false, tone: 'ink' | 'danger' = 'ink') => (
    <Pressable key={title} accessibilityRole="button" onPress={onPress} style={{ paddingVertical: space[3], borderTopWidth: first ? 0 : 1, borderTopColor: t.track }}>
      <Txt c={tone} style={{ fontFamily: font.bodySemi }}>{title}</Txt>
      <Txt v="label" c="muted" style={{ marginTop: space.half, fontFamily: font.body }}>{sub}</Txt>
    </Pressable>
  );
  const toggle = (title: string, sub: string, on: boolean, onChange: (v: boolean) => void, first = false) => (
    <Pressable key={title} accessibilityRole="switch" accessibilityState={{ checked: on }} onPress={() => onChange(!on)} style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3], borderTopWidth: first ? 0 : 1, borderTopColor: t.track }}>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontFamily: font.bodySemi }}>{title}</Txt>
        <Txt v="label" c="muted" style={{ marginTop: space.half, fontFamily: font.body }}>{sub}</Txt>
      </View>
      <Toggle on={on} onChange={onChange} />
    </Pressable>
  );
  const sentCount = s.readings.filter((r) => r.sync === 'synced').length;

  return (
    <Ground pad={false}>
      <ScrollView contentContainerStyle={{ paddingTop: screen.top, paddingHorizontal: space.screen, paddingBottom: screen.insets.bottom + space[12] }}>
        <TopBar title="Demo" />
        <Soft style={{ marginTop: space[3], padding: space[4], backgroundColor: t.accentSoft }}>
          <Txt style={{ fontFamily: font.bodySemi }}>This is the demo app</Txt>
          <Txt v="label" c="ink2" style={{ marginTop: space[1], fontFamily: font.body }}>
            There’s no real scale here. Weigh-ins come from a pretend scale that sends the same signals your scale does. They stay in {APP} unless you turn on Health Connect below.
          </Txt>
        </Soft>

        <Button label="Step on scale" style={{ marginTop: space[4] }} disabled={!!s.live} onPress={() => { home(); setTimeout(() => stepOn(), 400); }} />
        <Txt v="caption" c="muted" style={{ marginTop: space[2], textAlign: 'center' }}>Weight counts up, settles, reads body composition and saves by itself on Home</Txt>

        <SectionLabel>Weigh-ins</SectionLabel>
        <Soft style={{ paddingHorizontal: space[4] }}>
          {row('Step on with socks on', 'Weight only, no body composition', () => { home(); setTimeout(() => stepOn({ bodyComposition: false }), 400); }, true)}
          {row('Weigh in manually', 'The Weigh in screen, with the pretend scale answering', () => go('/weigh'))}
          {row(`Add readings while ${APP} was closed`, 'Two readings, last night and this morning', () => { addWhileClosed(); home(); })}
        </Soft>

        <SectionLabel>Your data</SectionLabel>
        <Soft style={{ paddingHorizontal: space[4] }}>
          {row('Fill 30 days of history', 'Sample readings up to yesterday, for Trends and History', () => { seedHistory(); home(); }, true)}
          {row('Clear all readings', `Removes the ${s.readings.length} demo readings`, () => { clearReadings(); home(); })}
          {row('Start over from the welcome screen', 'Clears everything and runs onboarding again', startOver)}
        </Soft>

        <SectionLabel>Screens to try</SectionLabel>
        <Soft style={{ paddingHorizontal: space[4] }}>
          {toggle('Bluetooth is off', 'Weigh in shows the Bluetooth off screen', d.bluetoothOff, (v) => d.set({ bluetoothOff: v }), true)}
          {toggle('Scale can’t be found', 'Weigh in gives up after a few seconds; pairing finds a scale it doesn’t know', d.scaleMissing, (v) => d.set({ scaleMissing: v }))}
          {row('Health Connect sync paused', 'Home shows the sync warning', () => { useOrbit.setState({ syncPaused: true }); home(); })}
          {row('Auto-add is off', 'Home shows the auto-add warning', () => { s.setAuto('off'); home(); })}
          {row('Background listening not possible', 'For phones that stop apps in the background', () => { s.setAuto('unsupported'); go('/auto-unsupported'); })}
          {row('Scale not recognised', 'The pairing dead end', () => go('/onboarding/unsupported'))}
          {row('Empty first run', 'No readings and no goal yet', () => { clearReadings(); s.setGoal(undefined); home(); })}
          {row('Put these screens back to normal', 'Turns the warnings and switches above off', () => { resetScreens(); setNote('Screens are back to normal.'); })}
        </Soft>

        <SectionLabel>Health Connect</SectionLabel>
        <Soft style={{ paddingHorizontal: space[4] }}>
          {toggle(
            'Send demo readings to Health Connect',
            'Off by default. Turning it on asks Health Connect, then sends the demo readings',
            !!s.settings.demoHealth,
            async (v) => {
              setBusy(true);
              const ok = await setDemoHealth(v);
              setBusy(false);
              setNote(v ? (ok ? 'Demo readings are going to Health Connect.' : 'Health Connect didn’t allow it, so nothing was sent.') : `New demo readings stay in ${APP}.`);
            },
            true,
          )}
          {row(
            busy ? 'Working…' : 'Remove demo readings from Health Connect',
            `Deletes only what this demo app wrote. ${sentCount ? `${sentCount} readings sent so far.` : 'Nothing sent yet.'}`,
            async () => {
              setBusy(true);
              const ok = await removeAllOwnRecords();
              setBusy(false);
              setNote(ok ? 'Removed everything the demo wrote to Health Connect.' : 'Couldn’t reach Health Connect, so nothing was removed.');
            },
            false,
            'danger',
          )}
        </Soft>
        {note && (
          <Txt v="label" c="accentText" style={{ marginTop: space[3], textAlign: 'center', fontFamily: font.bodySemi }}>
            {note}
          </Txt>
        )}
        <Txt v="caption" c="muted" style={{ marginTop: space[5], textAlign: 'center' }}>
          {INSTALLED}. Real Bluetooth and closed-app capture need the scale test app.
        </Txt>
      </ScrollView>
    </Ground>
  );
}
