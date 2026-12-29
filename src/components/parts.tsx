import type { ReactNode } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Polyline } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';
import { font } from '../theme/tokens';
import { Icon, type IconName } from '../ui/icons';
import { Soft, Txt } from '../ui/kit';

export function RoundButton({ icon, label, href, onPress }: { icon: IconName; label: string; href?: Href; onPress?: () => void }) {
  const { t } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress ?? (() => (href ? router.push(href) : router.back()))}>
      <Soft r={24} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} color={t.ink2} />
      </Soft>
    </Pressable>
  );
}

export function TopBar({ title, left, right }: { title?: string; left?: ReactNode; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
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
        style={{ width: 100, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: on ? t.acsoft : 'transparent' }}
      >
        <Icon name={icon} color={on ? t.actext : t.muted} size={22} />
        <Txt v="caption" c={on ? 'actext' : 'muted'} style={{ fontFamily: on ? font.bodySemi : font.bodyMedium }}>
          {label}
        </Txt>
      </Pressable>
    );
  };
  return (
    <View testID="overlay-nav" style={{ position: 'absolute', left: 24, right: 24, bottom: insets.bottom + 24 }}>
      <Soft r={36} style={{ height: 72, padding: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: Platform.OS === 'android' ? t.navSolid : t.nav }}>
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
    <Svg width={118} height={26} viewBox="0 0 118 26" style={{ marginTop: 10 }}>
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
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
      <Svg width={12} height={12} viewBox="0 0 24 24">
        <Path d={d} fill="none" stroke={ok ? t.ok : t.flag} strokeWidth={3} strokeLinecap="round" />
      </Svg>
      <Txt v="label" c={ok ? 'ok' : 'flag'}>
        {text}
      </Txt>
    </View>
  );
}


export function MetricCard({ label, value, unit, range, points, onPress }: { label: string; value: string; unit: string; range: Range; points: number[]; onPress?: () => void }) {
  const { t } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      <Soft style={{ width: 148, height: 132, padding: 14 }}>
        <Txt v="label" c="muted" style={{ fontFamily: font.body }}>
          {label}
        </Txt>
        <Txt v="metric" style={{ marginTop: 4 }}>
          {value}
          <Txt v="body" c="muted">
            {unit}
          </Txt>
        </Txt>
        <RangeChip range={range} />
        <Sparkline points={points} color={range === 'in' ? t.ok : range === 'none' ? t.actext : t.flag} />
      </Soft>
    </Pressable>
  );
}

export function Toggle({ on, onChange }: { on: boolean; onChange?: (v: boolean) => void }) {
  const { t } = useTheme();
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} onPress={() => onChange?.(!on)}>
      <View style={{ width: 48, height: 28, padding: 3, borderRadius: 14, backgroundColor: on ? t.accent : t.track, alignItems: on ? 'flex-end' : 'flex-start' }}>
        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: on ? t.acink : t.muted }} />
      </View>
    </Pressable>
  );
}

export function Segmented({ items, value, onChange, h = 40 }: { items: string[]; value: number; onChange?: (i: number) => void; h?: number }) {
  const { t } = useTheme();
  return (
    <Soft r={h / 2 + 4} style={{ flexDirection: 'row', gap: 4, padding: 4 }}>
      {items.map((it, i) => (
        <Pressable
          key={it}
          accessibilityRole="radio"
          accessibilityState={{ selected: i === value }}
          onPress={() => onChange?.(i)}
          style={{ flex: 1, height: h, borderRadius: h / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: i === value ? t.accent : 'transparent' }}
        >
          <Txt v="label" c={i === value ? 'acink' : 'muted'} style={{ fontFamily: font.bodySemi, fontSize: 14 }}>
            {it}
          </Txt>
        </Pressable>
      ))}
    </Soft>
  );
}

export function IconTile({ icon, tone = 'accent' }: { icon: IconName; tone?: 'accent' | 'flag' | 'muted' }) {
  const { t } = useTheme();
  const bg = tone === 'accent' ? t.acsoft : t.seg;
  const fg = tone === 'accent' ? t.actext : tone === 'flag' ? t.flag : t.muted;
  return (
    <View style={{ width: 64, height: 64, borderRadius: 22, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} color={fg} size={30} stroke={2} />
    </View>
  );
}

export function Steps({ n, of = 4 }: { n: number; of?: number }) {
  const { t } = useTheme();
  return (
    <View style={{ marginTop: 16 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {Array.from({ length: of }, (_, i) => (
          <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < n ? t.accent : t.track }} />
        ))}
      </View>
      <Txt v="label" c="muted" style={{ marginTop: 8, fontFamily: font.body }}>
        Step {n} of {of}
      </Txt>
    </View>
  );
}

export function Row({ label, value, valueColor = 'muted', first, onPress, chevron = true }: { label: string; value?: ReactNode; valueColor?: 'muted' | 'ok' | 'actext' | 'flag'; first?: boolean; onPress?: () => void; chevron?: boolean }) {
  const { t } = useTheme();
  return (
    <Pressable onPress={onPress} style={{ minHeight: 50, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderTopWidth: first ? 0 : 1, borderTopColor: t.track }}>
      <Txt style={{ flexShrink: 1 }}>{label}</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
        {typeof value === 'string' ? (
          <Txt v="label" c={valueColor} style={{ fontSize: 14, fontFamily: font.body }}>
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
        <Txt c="ink2" style={{ marginTop: 10, lineHeight: 22 }}>
          {sub}
        </Txt>
      ) : null}
    </View>
  );
}

/** A screen's buttons. Ground lays it out as a footer under the scrolling content, so it never covers it. */
export function BottomActions({ children, bottom = 32 }: { children: ReactNode; bottom?: number }) {
  const insets = useSafeAreaInsets();
  return <View style={{ paddingHorizontal: 24, paddingTop: 12, paddingBottom: insets.bottom + bottom, gap: 8 }}>{children}</View>;
}
BottomActions.isFooter = true;
