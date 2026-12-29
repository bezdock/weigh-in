import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOrbit } from '../data/store';
import { useTheme } from '../theme/ThemeProvider';
import { font } from '../theme/tokens';
import { Icon } from '../ui/icons';
import { Soft, Txt } from '../ui/kit';
import { DEMO_APP } from './flag';
import { stepOn } from './simScale';

/** A small "Demo" tag under the status bar on every screen, so the demo is never mistaken for Orbit. Opens the demo panel. */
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
      hitSlop={10}
      style={{ position: 'absolute', top: insets.top + 1, right: 24, height: 16, paddingHorizontal: 8, borderRadius: 8, backgroundColor: t.acsoft, justifyContent: 'center', zIndex: 10 }}
    >
      <Txt v="caption" c="actext" style={{ fontFamily: font.bodySemi, fontSize: 10, lineHeight: 12, letterSpacing: 0.6 }}>
        DEMO
      </Txt>
    </Pressable>
  );
}

/** Home's demo bar above the tabs: Step on scale runs the pretend scale through the real automatic path. */
export function StepOnBar() {
  const { t } = useTheme();
  const insets = useSafeAreaInsets();
  const live = useOrbit((s) => !!s.live);
  if (!DEMO_APP) return null;
  return (
    <View testID="overlay-stepon" style={{ position: 'absolute', left: 24, right: 24, bottom: insets.bottom + 24 + 72 + 12, flexDirection: 'row', gap: 8 }}>
      <Pressable
        accessibilityRole="button"
        disabled={live}
        onPress={() => stepOn()}
        style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 26, backgroundColor: live ? t.track : t.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, transform: [{ scale: pressed ? 0.97 : 1 }] })}
      >
        <Icon name="scale" color={live ? t.muted : t.acink} size={20} stroke={2} />
        <Txt style={{ color: live ? t.muted : t.acink, fontFamily: font.headBold, fontSize: 16 }}>{live ? 'Reading you now' : 'Step on scale'}</Txt>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Demo panel" onPress={() => router.push('/demo')}>
        <Soft r={26} style={{ height: 52, paddingHorizontal: 18, justifyContent: 'center', backgroundColor: t.navSolid }}>
          <Txt style={{ fontFamily: font.bodySemi, fontSize: 15 }}>Demo</Txt>
        </Soft>
      </Pressable>
    </View>
  );
}
