import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { BottomActions, Headline, IconTile, Steps, TopBar } from '../../components/parts';
import { font, size, space, type } from '../../theme/tokens';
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
      <View style={{ marginTop: space[5] }}>
        <IconTile icon="heart" />
      </View>
      <Headline top={16} title="Share readings with Health Connect" sub="Android's health store. Other health apps you connect to it can see your readings there." />
      <Soft style={{ marginTop: space[4], padding: space[4] }}>
        <Txt style={{ fontFamily: font.bodySemi }}>What {APP} shares</Txt>
        <Txt c="ink2" style={{ ...type.body, marginTop: space[1] }}>{TYPES}</Txt>
        <Txt v="label" c="muted" style={{ marginTop: space[2] }}>Health Connect asks next. You can untick any of these there, now or later.</Txt>
      </Soft>
      {DEMO_APP && (
        <Txt v="label" c="accentText" style={{ marginTop: space[4] }}>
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
