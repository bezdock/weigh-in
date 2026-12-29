import { View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { Dial } from '../../components/Dial';
import { BottomActions, Headline } from '../../components/parts';
import { useTheme } from '../../theme/ThemeProvider';
import { font } from '../../theme/tokens';
import { Button, Ground, Txt } from '../../ui/kit';
import { APP } from '../../brand';

export default function Welcome() {
  const { t } = useTheme();
  return (
    <Ground>
      <View style={{ height: 44 }} />
      <Dial fraction={0.33} top={36}>
        <Svg width={300} height={300} viewBox="0 0 300 300" style={{ position: 'absolute' }}>
          {[146, 96].map((r) => (
            <Circle key={r} cx={150} cy={150} r={r} fill="none" stroke={t.track} strokeWidth={1.5} />
          ))}
        </Svg>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 100, alignItems: 'center' }}>
          <Txt v="display" c="actext" style={{ fontSize: 64, lineHeight: 64 }}>{APP}</Txt>
          <Txt c="muted" style={{ marginTop: 10, fontSize: 14 }}>for your smart scale</Txt>
        </View>
      </Dial>
      <Headline top={28} title={`Step on. ${APP} does the rest.`} sub="Readings add themselves and go to Health Connect. Nothing to tap." />
      <BottomActions bottom={48}>
        <Button label="Get started" onPress={() => router.push('/onboarding/profile')} />
        <Txt v="label" c="muted" style={{ textAlign: 'center', marginTop: 21, fontFamily: font.body }}>Takes about a minute</Txt>
      </BottomActions>
    </Ground>
  );
}
