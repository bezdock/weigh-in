import type { ReactNode } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Polyline } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';
import { font, radius, size, space, type } from '../theme/tokens';
import { Icon, type IconName } from '../ui/icons';
import { Soft, Txt } from '../ui/kit';

export function RoundButton({ icon, label, href, onPress }: { icon: IconName; label: string; href?: Href; onPress?: () => void }) {
  const { t } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress ?? (() => (href ? router.push(href) : router.back()))}>
      <Soft r={24} style={{ width: size.touch, height: size.touch, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} color={t.ink2} />
      </Soft>
    </Pressable>
  );
}

export function TopBar({ title, left, right }: { title?: string; left?: ReactNode; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: size.touch }}>
      {left ?? <RoundButton icon="back" label="Back" />}
      <Txt v="title" style={{ flex: 1 }}>
        {title ?? ''}
      </Txt>
      {right}
    </View>
  );
}

export function Nav({ active }: { active: 'home' | 'trends' | 'history' }) {
  const { t } = useTheme();
  const insets = useSafeAreaInsets();
  const tab = (key: typeof active, label: string, icon: IconName, href: Href) => {
    const on = key === active;
    return (
      <Pressable
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
        onPress={() => !on && router.replace(href)}
        style={{ width: size[25], height: size.button, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center', gap: space.half, backgroundColor: on ? t.accentSoft : 'transparent' }}
      >
        <Icon name={icon} color={on ? t.accentText : t.muted} size={22} />
        <Txt v="caption" c={on ? 'accentText' : 'muted'} style={{ fontFamily: on ? font.bodySemi : font.bodyMedium }}>
          {label}
        </Txt>
      </Pressable>
    );
  };
  return (
    <View testID="overlay-nav" style={{ position: 'absolute', left: 24, right: 24, bottom: insets.bottom + 24 }}>
      <Soft r={36} style={{ height: size.tabBar, padding: space[2], flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Platform.OS === 'android' ? t.navSolid : t.nav }}>
        {tab('home', 'Home', 'home', '/')}
        {tab('trends', 'Trends', 'trends', '/trends')}
        {tab('history', 'History', 'hist', '/history')}
      </Soft>
    </View>
  );
}

export function Sparkline({ points, color }: { points: number[]; color: string }) {
  if (points.length < 2) return null;
  const lo = Math.min(...points);
  const hi = Math.max(...points);
  const span = hi - lo || 1;
  const pts = points.map((p, i) => `${(2 + (i * 114) / (points.length - 1)).toFixed(1)},${(22 - ((p - lo) / span) * 18).toFixed(1)}`).join(' ');
  return (
    <Svg width={118} height={26} viewBox="0 0 118 26" style={{ marginTop: space[3] }}>
      <Polyline points={pts} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export type Range = 'below' | 'in' | 'above' | 'none';

export function RangeChip({ range }: { range: Range }) {
  const { t } = useTheme();
  if (range === 'none') return null;
  const ok = range === 'in';
  const text = ok ? 'In range' : range === 'above' ? 'Above range' : 'Below range';
  const d = ok ? 'M5 12.5l4.5 4.5L19 7.5' : range === 'above' ? 'M12 19V5M6 11l6-6 6 6' : 'M12 5v14M6 13l6 6 6-6';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[1], marginTop: space.half }}>
      <Svg width={12} height={12} viewBox="0 0 24 24">
        <Path d={d} fill="none" stroke={ok ? t.ok : t.flag} strokeWidth={3} strokeLinecap="round" />
      </Svg>
      <Txt v="label" c={ok ? 'ok' : 'flag'}>
        {text}
      </Txt>
    </View>
  );
}



export function Toggle({ on, onChange }: { on: boolean; onChange?: (v: boolean) => void }) {
  const { t } = useTheme();
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} onPress={() => onChange?.(!on)}>
      <View style={{ width: size.touch, height: size[7], padding: space[1], borderRadius: radius.full, backgroundColor: on ? t.accent : t.track, alignItems: on ? 'flex-end' : 'flex-start' }}>
        <View style={{ width: 22, height: 22, borderRadius: radius.full, backgroundColor: on ? t.onAccent : t.muted }} />
      </View>
    </Pressable>
  );
}

export function Segmented({ items, value, onChange, h = 40 }: { items: string[]; value: number; onChange?: (i: number) => void; h?: number }) {
  const { t } = useTheme();
  return (
    <Soft r={h / 2 + 4} style={{ flexDirection: 'row', gap: space[1], padding: space[1] }}>
      {items.map((it, i) => (
        <Pressable
          key={it}
          accessibilityRole="radio"
          accessibilityState={{ selected: i === value }}
          onPress={() => onChange?.(i)}
          style={{ flex: 1, height: h, borderRadius: h / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: i === value ? t.accent : 'transparent' }}
        >
          <Txt v="label" c={i === value ? 'onAccent' : 'muted'} style={{ ...type.body, fontFamily: font.bodySemi }}>
            {it}
          </Txt>
        </Pressable>
      ))}
    </Soft>
  );
}

export function IconTile({ icon, tone = 'accent' }: { icon: IconName; tone?: 'accent' | 'flag' | 'muted' }) {
  const { t } = useTheme();
  const bg = tone === 'accent' ? t.accentSoft : t.seg;
  const fg = tone === 'accent' ? t.accentText : tone === 'flag' ? t.flag : t.muted;
  return (
    <View style={{ width: size[16], height: size[16], borderRadius: radius.card, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} color={fg} size={30} stroke={2} />
    </View>
  );
}

export function Steps({ n, of = 4 }: { n: number; of?: number }) {
  const { t } = useTheme();
  return (
    <View style={{ marginTop: space[4] }}>
      <View style={{ flexDirection: 'row', gap: space[2] }}>
        {Array.from({ length: of }, (_, i) => (
          <View key={i} style={{ flex: 1, height: 4, borderRadius: radius.full, backgroundColor: i < n ? t.accent : t.track }} />
        ))}
      </View>
      <Txt v="label" c="muted" style={{ marginTop: space[2], fontFamily: font.body }}>
        Step {n} of {of}
      </Txt>
    </View>
  );
}

export function Row({ label, value, valueColor = 'muted', first, onPress, chevron = true }: { label: string; value?: ReactNode; valueColor?: 'muted' | 'ok' | 'accentText' | 'flag'; first?: boolean; onPress?: () => void; chevron?: boolean }) {
  const { t } = useTheme();
  return (
    <Pressable onPress={onPress} style={{ minHeight: size.row, paddingVertical: space[2], flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[3], borderTopWidth: first ? 0 : 1, borderTopColor: t.track }}>
      <Txt style={{ flexShrink: 1 }}>{label}</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], flexShrink: 1 }}>
        {typeof value === 'string' ? (
          <Txt v="label" c={valueColor} style={{ ...type.body, fontFamily: font.body }}>
            {value}
          </Txt>
        ) : (
          value
        )}
        {chevron && <Icon name="chev" color={t.muted} size={16} stroke={2} />}
      </View>
    </Pressable>
  );
}

export function Headline({ title, sub, top = 20 }: { title: string; sub?: string; top?: number }) {
  return (
    <View style={{ marginTop: top }}>
      <Txt v="headline">{title}</Txt>
      {sub ? (
        <Txt c="ink2" style={{ marginTop: space[3] }}>
          {sub}
        </Txt>
      ) : null}
    </View>
  );
}

/** A screen's buttons. Ground lays it out as a footer under the scrolling content, so it never covers it. */
export function BottomActions({ children, bottom = 32 }: { children: ReactNode; bottom?: number }) {
  const insets = useSafeAreaInsets();
  return <View style={{ paddingHorizontal: space[6], paddingTop: space[3], paddingBottom: insets.bottom + bottom, gap: space[2] }}>{children}</View>;
}
BottomActions.isFooter = true;
