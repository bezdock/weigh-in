import { Children, isValidElement, type ReactNode } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';
import { font, radius, size, space, type } from '../theme/tokens';

/**
 * Android's SVG renderer drops the alpha inside an rgba() stop colour and draws it solid, which turned the
 * soft glows into strong blobs on phones (browsers were fine). So the alpha goes in stopOpacity instead.
 */
function splitAlpha(c: string): { color: string; opacity: number } {
  // Theme colours are #RRGGBB or #RRGGBBAA (design/ builds them that way).
  if (/^#[0-9a-f]{8}$/i.test(c)) return { color: c.slice(0, 7), opacity: parseInt(c.slice(7), 16) / 255 };
  return { color: c, opacity: 1 };
}

/** Space a screen needs above and below its content: status bar plus breathing room, and the tab bar. */
export function useScreenSpace() {
  const insets = useSafeAreaInsets();
  return {
    top: insets.top + space[5],
    /** Bottom padding for scrolling content on a tab screen, so the last item clears the floating tab bar. */
    tabs: insets.bottom + space.section + size.tabBar + space[5],
    insets,
  };
}

const GROUND_PNG = { dark: require('../../assets/images/ground-dark.png'), light: require('../../assets/images/ground-light.png') };

/**
 * The page background: colour plus the two soft glows from the canvas. Phones get a dithered image of the
 * same gradients, because low-alpha SVG gradients band into visible rings there; the web renders keep SVG.
 */
function Glow() {
  const { t, mode } = useTheme();
  if (Platform.OS !== 'web') return <Image source={GROUND_PNG[mode]} style={StyleSheet.absoluteFill} resizeMode="stretch" />;
  const g1 = splitAlpha(t.glow1);
  const g2 = splitAlpha(t.glow2);
  return (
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
  );
}

/** A soft fade under the status bar, so content scrolling up doesn't end in a hard cut or run under the clock. */
export function TopScrim() {
  const { t } = useTheme();
  const insets = useSafeAreaInsets();
  const bg = splitAlpha(t.bg);
  // The web renders used for the screen checks have no status bar to fade under.
  if (Platform.OS === 'web') return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: insets.top + space.inset }}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="scrim" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={bg.color} stopOpacity={1} />
            <Stop offset={String(insets.top / (insets.top + space.inset))} stopColor={bg.color} stopOpacity={0.92} />
            <Stop offset="1" stopColor={bg.color} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#scrim)" />
      </Svg>
    </View>
  );
}

/**
 * The page ground. With pad (the default) the content scrolls, and a BottomActions child becomes a footer
 * below the scroll area, so buttons take their own space and never cover content on short screens.
 * Without pad, the screen brings its own ScrollView and uses useScreenSpace for its padding.
 */
export function Ground({ children, pad = true }: { children: ReactNode; pad?: boolean; scroll?: boolean }) {
  const { t } = useTheme();
  const { top, insets } = useScreenSpace();
  const kids = Children.toArray(children);
  const footer = kids.filter((c) => isValidElement(c) && (c.type as { isFooter?: boolean }).isFooter);
  const body = kids.filter((c) => !footer.includes(c));
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Glow />
      {pad ? (
        <>
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ flexGrow: 1, paddingTop: top, paddingHorizontal: space.screen, paddingBottom: footer.length ? space.inset : insets.bottom + space.section }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {body}
          </ScrollView>
          {footer}
        </>
      ) : (
        <View style={{ flex: 1 }}>{children}</View>
      )}
      <TopScrim />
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
          boxShadow: `0px ${space.stack}px ${space.inset}px ${t.cardShadow}`,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

type Variant = 'display' | 'numeral' | 'headline' | 'metric' | 'title' | 'button' | 'subtitle' | 'body' | 'label' | 'caption' | 'micro';
/** Text styles from the design system (design/tokens/type.tokens.json). */
const SIZES: Record<Variant, TextStyle> = type;

export function Txt({
  v = 'body',
  c = 'ink',
  style,
  children,
  numberOfLines,
  onPress,
  maxScale,
}: {
  onPress?: () => void;
  /** Caps how far the phone's font size setting enlarges this text, for big numbers that must fit a shape. */
  maxScale?: number;
  v?: Variant;
  c?: 'ink' | 'ink2' | 'muted' | 'accentText' | 'onAccent' | 'ok' | 'flag' | 'danger' | 'onDanger';
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  numberOfLines?: number;
}) {
  const { t } = useTheme();
  const tabular: TextStyle = v === 'display' || v === 'metric' ? { fontVariant: ['tabular-nums'] } : {};
  return (
    <Text numberOfLines={numberOfLines} onPress={onPress} maxFontSizeMultiplier={maxScale} suppressHighlighting style={[SIZES[v], tabular, { color: t[c] }, style]}>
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
  const fg = disabled ? t.muted : kind === 'primary' ? t.onAccent : kind === 'danger' ? t.onDanger : kind === 'soft' ? t.ink : t.ink2;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          height: kind === 'primary' ? size.button : size.buttonSoft,
          borderRadius: radius.control,
          backgroundColor: bg,
          borderWidth: kind === 'soft' ? 1 : 0,
          borderColor: t.edge,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: space.inline,
          paddingHorizontal: space[5],
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        style,
      ]}
    >
      {icon}
      <Text style={[kind === 'primary' ? SIZES.button : SIZES.subtitle, { color: fg }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Pill({ children, color = 'ink2', bg = 'seg', lead, onPress }: { children: ReactNode; color?: 'ink2' | 'muted' | 'flag' | 'ok' | 'accentText'; bg?: 'seg' | 'accentSoft'; lead?: ReactNode; onPress?: () => void }) {
  const { t } = useTheme();
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.inline, minHeight: size.chip, flexShrink: 1, paddingHorizontal: space.stack, borderRadius: radius.control, backgroundColor: t[bg] }}>
      {lead}
      <Txt v="label" c={color} numberOfLines={1} style={{ flexShrink: 1 }}>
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
    <Txt v="label" c="muted" style={{ marginTop: space.section, marginBottom: space.gapSm, fontFamily: font.bodySemi }}>
      {children}
    </Txt>
  );
}

export function Divider() {
  const { t } = useTheme();
  return <View style={{ height: 1, backgroundColor: t.track }} />;
}
