import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { BottomActions, Headline, IconTile, Steps, TopBar } from '../../components/parts';
import { font } from '../../theme/tokens';
import { connectHealth } from '../../health/sync';
import { DEMO_APP } from '../../demo/flag';
import { useTheme } from '../../theme/ThemeProvider';
import { Button, Ground, Soft, Txt } from '../../ui/kit';
import { APP } from '../../brand';

const TYPES = 'Weight, body fat, resting burn (BMR), lean mass, body water and height.';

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
      <Headline top={16} title="Share readings with Health Connect" sub="Android's health store. Other health apps you connect to it can see your readings there." />
      <Soft style={{ marginTop: 16, padding: 16 }}>
        <Txt style={{ fontFamily: font.bodySemi }}>What {APP} shares</Txt>
        <Txt c="ink2" style={{ marginTop: 4, fontSize: 14, lineHeight: 21 }}>{TYPES}</Txt>
        <Txt v="label" c="muted" style={{ marginTop: 8, lineHeight: 19 }}>Health Connect asks next. You can untick any of these there, now or later.</Txt>
      </Soft>
      {DEMO_APP && (
        <Txt v="label" c="actext" style={{ marginTop: 14, lineHeight: 19 }}>
          Demo: allowing this only shows the Health Connect step. Pretend readings stay in {APP} until you turn on Health Connect in the demo panel.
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
