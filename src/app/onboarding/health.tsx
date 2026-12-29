import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { BottomActions, Headline, IconTile, Steps, Toggle, TopBar } from '../../components/parts';
import { connectHealth } from '../../health/sync';
import { DEMO_APP } from '../../demo/flag';
import { useTheme } from '../../theme/ThemeProvider';
import { Button, Ground, Soft, Txt } from '../../ui/kit';

const TYPES = ['Weight', 'Body fat', 'Basal metabolic rate', 'Lean body mass', 'Body water'];

export default function Health() {
  const { t } = useTheme();
  const [busy, setBusy] = useState(false);
  return (
    <Ground>
      <TopBar />
      <Steps n={2} />
      <View style={{ marginTop: 20 }}>
        <IconTile icon="heart" />
      </View>
      <Headline top={16} title="Send readings to Samsung Health" sub="Orbit writes each reading to Health Connect. Samsung Health picks it up from there." />
      <Soft style={{ marginTop: 16, paddingHorizontal: 16 }}>
        {TYPES.map((x, i) => (
          <View key={x} style={{ height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: i ? 1 : 0, borderTopColor: t.track }}>
            <Txt>{x}</Txt>
            <Toggle on />
          </View>
        ))}
      </Soft>
      {DEMO_APP && (
        <Txt v="label" c="actext" style={{ marginTop: 14, lineHeight: 19 }}>
          Demo: allowing this only shows the Health Connect step. Pretend readings stay on this phone until you turn on Samsung Health in the demo panel.
        </Txt>
      )}
      <BottomActions>
        <Button
          label={busy ? 'Opening Health Connect' : 'Allow in Health Connect'}
          disabled={busy}
          onPress={async () => {
            setBusy(true);
            await connectHealth().catch(() => false);
            setBusy(false);
            router.push('/onboarding/pair');
          }}
        />
        <Button kind="text" label="Not now" onPress={() => router.push('/onboarding/pair')} />
      </BottomActions>
    </Ground>
  );
}
