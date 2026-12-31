import { View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { Dial } from '../../components/Dial';
import { BottomActions, Headline } from '../../components/parts';
import { useTheme } from '../../theme/ThemeProvider';
import { font, size, space, type } from '../../theme/tokens';
import { Button, Ground, Txt } from '../../ui/kit';
import { APP } from '../../brand';

export default function Welcome() {
  const { t } = useTheme();
  return (
    <Ground>
      <View style={{ height: size.touch }} />
      <Dial
        fraction={0.33}
        size={size.ringLarge}
        top={space[8]}
        overlay={
          <Svg width={size.ringLarge} height={size.ringLarge} viewBox="0 0 300 300" style={{ position: 'absolute' }}>
            {[146, 96].map((r) => (
              <Circle key={r} cx={150} cy={150} r={r} fill="none" stroke={t.track} strokeWidth={1.5} />
            ))}
          </Svg>
        }
      >
        <Txt v="numeral" c="accentText" maxScale={1.15}>{APP}</Txt>
        <Txt c="muted" maxScale={1.15}>for your smart scale</Txt>
      </Dial>
      <Headline top={28} title={`Step on. ${APP} does the rest.`} sub="Readings add themselves and go to Health Connect. Nothing to tap." />
      <BottomActions bottom={48}>
        <Button label="Get started" onPress={() => router.push('/onboarding/profile')} />
        <Txt v="label" c="muted" style={{ textAlign: 'center', marginTop: space[5], fontFamily: font.body }}>Takes about a minute</Txt>
      </BottomActions>
    </Ground>
  );
}
