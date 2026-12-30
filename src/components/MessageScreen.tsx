import { View } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../theme/ThemeProvider';
import { font, radius, size, space, type } from '../theme/tokens';
import type { IconName } from '../ui/icons';
import { Button, Ground, Soft, Txt } from '../ui/kit';
import { BottomActions, Headline, IconTile, RoundButton, TopBar } from './parts';

/** Full-screen message with numbered tips and two actions: errors, Bluetooth off, not supported. */
export function MessageScreen({
  title,
  icon,
  heading,
  sub,
  tips = [],
  primary,
  secondary,
}: {
  title: string;
  icon: IconName;
  heading: string;
  sub: string;
  tips?: string[];
  primary: { label: string; onPress: () => void };
  secondary?: { label: string; onPress: () => void };
}) {
  const { t } = useTheme();
  return (
    <Ground>
      <TopBar title={title} left={<RoundButton icon="close" label="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />} />
      <View style={{ marginTop: space[12] }}>
        <IconTile icon={icon} tone="flag" />
      </View>
      <Headline title={heading} sub={sub} />
      {tips.length > 0 && (
        <Soft style={{ marginTop: space[5], paddingHorizontal: space[4] }}>
          {tips.map((tip, i) => (
            <View key={tip} style={{ flexDirection: 'row', gap: space[3], paddingVertical: space[3], borderTopWidth: i ? 1 : 0, borderTopColor: t.track }}>
              <View style={{ width: size[6], height: size[6], borderRadius: radius.full, backgroundColor: t.seg, alignItems: 'center', justifyContent: 'center' }}>
                <Txt v="caption" c="ink2" style={{ fontFamily: font.bodySemi }}>{i + 1}</Txt>
              </View>
              <Txt c="ink2" style={{ ...type.body, flex: 1 }}>{tip}</Txt>
            </View>
          ))}
        </Soft>
      )}
      <BottomActions>
        <Button label={primary.label} onPress={primary.onPress} />
        {secondary && <Button kind="text" label={secondary.label} onPress={secondary.onPress} />}
      </BottomActions>
    </Ground>
  );
}
