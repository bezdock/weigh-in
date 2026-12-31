import { Pressable } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { font, radius, space, type } from '../theme/tokens';
import { Txt } from '../ui/kit';
import { DEMO_APP } from './flag';

/** A small "Demo" tag under the status bar on every screen, so the demo is never mistaken for the real app. Opens the demo panel. */
export function DemoTag() {
  const { t } = useTheme();
  const insets = useSafeAreaInsets();
  if (!DEMO_APP) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Demo app. Open the demo panel"
      onPress={() => router.push('/demo')}
      testID="overlay-demotag"
      hitSlop={14}
      style={{ position: 'absolute', top: insets.top + 1, right: 20, height: 16, paddingHorizontal: space[2], borderRadius: radius.full, backgroundColor: t.ink, justifyContent: 'center', zIndex: 10 }}
    >
      <Txt v="caption" maxScale={1.2} style={{ ...type.micro, color: t.bg, fontFamily: font.bodySemi }}>
        DEMO
      </Txt>
    </Pressable>
  );
}
