import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';
import { font, radius } from '../theme/tokens';

/**
 * Android's SVG renderer drops the alpha inside an rgba() stop colour and draws it solid, which turned the
 * soft glows into strong blobs on phones (browsers were fine). So the alpha goes in stopOpacity instead.
 */
function splitAlpha(c: string): { color: string; opacity: number } {
  const m = c.match(/^rgba?\(([^)]+)\)$/);
  if (!m) return { color: c, opacity: 1 };
  const [r, g, b, a = '1'] = m[1].split(',').map((x) => x.trim());
  return { color: `rgb(${r},${g},${b})`, opacity: Number(a) };
}

/** The page ground: background colour with the two soft glows from the canvas. */
export function Ground({ children, scroll = false, pad = true }: { children: ReactNode; scroll?: boolean; pad?: boolean }) {
  const { t } = useTheme();
  const insets = useSafeAreaInsets();
  const g1 = splitAlpha(t.glow1);
  const g2 = splitAlpha(t.glow2);
  const inner = { paddingTop: insets.top + 18, paddingHorizontal: pad ? 24 : 0, paddingBottom: insets.bottom + 24 };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id="g1" cx="50%" cy="22%" rx="88%" ry="36%">
            <Stop offset="0" stopColor={g1.color} stopOpacity={g1.opacity} />
            <Stop offset="0.7" stopColor={g1.color} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="g2" cx="100%" cy="82%" rx="82%" ry="33%">
            <Stop offset="0" stopColor={g2.color} stopOpacity={g2.opacity} />
            <Stop offset="0.7" stopColor={g2.color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#g1)" />
        <Rect width="100%" height="100%" fill="url(#g2)" />
      </Svg>
      {scroll ? (
        <ScrollView contentContainerStyle={inner} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, inner]}>{children}</View>
      )}
    </View>
  );
}

/** The "glass but not glass" surface: a light translucent fill, a bright top edge and a soft shadow. */
export function Soft({ children, style, r = radius.card }: { children: ReactNode; style?: StyleProp<ViewStyle>; r?: number }) {
  const { t } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: t.surf,
          borderColor: t.edge,
          borderWidth: 1,
          borderTopColor: t.hi,
          borderRadius: r,
          // A CSS box shadow, drawn only outside the card. Android's elevation shadow assumes an opaque card
          // and showed through these translucent ones as a pale inner rectangle.
          boxShadow: '0px 10px 14px rgba(0,0,0,0.18)',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

type Variant = 'display' | 'headline' | 'metric' | 'title' | 'button' | 'body' | 'label' | 'caption';
const SIZES: Record<Variant, TextStyle> = {
  display: { fontFamily: font.head, fontSize: 76, lineHeight: 80, letterSpacing: -2.2 },
  headline: { fontFamily: font.head, fontSize: 30, lineHeight: 33, letterSpacing: -0.6 },
  metric: { fontFamily: font.head, fontSize: 28, lineHeight: 32 },
  title: { fontFamily: font.head, fontSize: 20, lineHeight: 26 },
  button: { fontFamily: font.headBold, fontSize: 17, lineHeight: 20 },
  body: { fontFamily: font.body, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: font.bodyMedium, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: font.body, fontSize: 12, lineHeight: 16 },
};

export function Txt({
  v = 'body',
  c = 'ink',
  style,
  children,
  numberOfLines,
  onPress,
}: {
  onPress?: () => void;
  v?: Variant;
  c?: 'ink' | 'ink2' | 'muted' | 'actext' | 'acink' | 'ok' | 'flag' | 'danger' | 'dangerink';
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  numberOfLines?: number;
}) {
  const { t } = useTheme();
  const tabular: TextStyle = v === 'display' || v === 'metric' ? { fontVariant: ['tabular-nums'] } : {};
  return (
    <Text numberOfLines={numberOfLines} onPress={onPress} suppressHighlighting style={[SIZES[v], tabular, { color: t[c] }, style]}>
      {children}
    </Text>
  );
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled,
  icon,
  style,
}: {
  label: string;
  onPress?: () => void;
  kind?: 'primary' | 'soft' | 'text' | 'danger';
  disabled?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { t } = useTheme();
  const bg = disabled ? t.track : kind === 'primary' ? t.accent : kind === 'danger' ? t.danger : kind === 'soft' ? t.surf : 'transparent';
  const fg = disabled ? t.muted : kind === 'primary' ? t.acink : kind === 'danger' ? t.dangerink : kind === 'soft' ? t.ink : t.ink2;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          height: kind === 'primary' ? 56 : 52,
          borderRadius: 28,
          backgroundColor: bg,
          borderWidth: kind === 'soft' ? 1 : 0,
          borderColor: t.edge,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          paddingHorizontal: 20,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        style,
      ]}
    >
      {icon}
      <Text style={[SIZES.button, { color: fg, fontFamily: kind === 'primary' ? font.headBold : font.bodySemi, fontSize: kind === 'primary' ? 17 : 16 }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Pill({ children, color = 'ink2', bg = 'seg', lead, onPress }: { children: ReactNode; color?: 'ink2' | 'muted' | 'flag' | 'ok' | 'actext'; bg?: 'seg' | 'acsoft'; lead?: ReactNode; onPress?: () => void }) {
  const { t } = useTheme();
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: t[bg] }}>
      {lead}
      <Txt v="label" c={color} numberOfLines={1}>
        {children}
      </Txt>
    </View>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress}>
      {body}
    </Pressable>
  ) : (
    body
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <Txt v="label" c="muted" style={{ marginTop: 18, marginBottom: 8, fontFamily: font.bodySemi }}>
      {children}
    </Txt>
  );
}

export function Divider() {
  const { t } = useTheme();
  return <View style={{ height: 1, backgroundColor: t.track }} />;
}
