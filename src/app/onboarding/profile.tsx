import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { BottomActions, Headline, Segmented, Steps, TopBar } from '../../components/parts';
import { useOrbit } from '../../data/store';
import { useTheme } from '../../theme/ThemeProvider';
import { font, radius, size, space, type } from '../../theme/tokens';
import { Button, Ground, Txt } from '../../ui/kit';
import { healthyWeight } from '../../body/composition';
import { LB_PER_KG } from '../../features/units';

function Field({ label, value, onChange, unit, placeholder, autoFocus, decimal, optional, hint }: { label: string; value: string; onChange: (s: string) => void; unit?: string; placeholder?: string; autoFocus?: boolean; decimal?: boolean; optional?: boolean; hint?: string }) {
  const { t } = useTheme();
  const [focus, setFocus] = useState(!!autoFocus);
  return (
    <View style={{ marginTop: space[4] }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: space[2] }}>
        <Txt v="label" c="ink2" style={{ fontFamily: font.bodyMedium }}>{label}</Txt>
        {optional ? <Txt v="label" c="muted" style={{ fontFamily: font.body }}>Optional</Txt> : null}
      </View>
      <View style={{ height: size.row, flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], borderRadius: radius.input, backgroundColor: t.field, borderWidth: focus ? 2 : 1, borderColor: focus ? t.accent : t.edge }}>
        <TextInput
          value={value}
          onChangeText={(s) => onChange(decimal ? s.replace(',', '.').replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1') : s.replace(/[^0-9]/g, ''))}
          keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
          placeholder={placeholder}
          placeholderTextColor={t.muted}
          autoFocus={autoFocus}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          accessibilityLabel={label}
          style={{ ...type.subtitle, flex: 1, color: t.ink, fontFamily: font.head, padding: 0 }}
        />
        {unit ? <Txt c="muted" style={{ ...type.body }}>{unit}</Txt> : null}
      </View>
      {hint ? <Txt v="caption" c="muted" style={{ marginTop: space[2] }}>{hint}</Txt> : null}
    </View>
  );
}

export default function Profile() {
  const s = useOrbit();
  const p = s.settings.profile;
  const [height, setHeight] = useState(String(p.heightCm));
  const [year, setYear] = useState('');
  const [sex, setSex] = useState(p.sex === 'male' ? 0 : 1);
  const [unit, setUnit] = useState(s.settings.unit === 'kg' ? 0 : 1);
  const h = Number(height);
  const y = Number(year);
  const thisYear = new Date().getFullYear();
  const [goal, setGoal] = useState('');
  const g = Number(goal);
  const lb = unit === 1;
  const goalKg = goal ? (lb ? g / LB_PER_KG : g) : undefined;
  const goalOk = goalKg === undefined || (goalKg >= 30 && goalKg <= 250);
  const valid = h >= 100 && h <= 230 && y >= thisYear - 100 && y <= thisYear - 10 && goalOk;
  const healthy = h >= 100 && h <= 230 ? healthyWeight(h, s.settings.bmiScale ?? 'asian').map((x) => (lb ? x * LB_PER_KG : x).toFixed(1)) : null;

  return (
    <Ground>
      <TopBar />
      <Steps n={1} />
      <Headline top={14} title="About you" sub="Body fat and muscle need these. They stay on this phone." />
      <Field label="Height" value={height} onChange={setHeight} unit="cm" autoFocus />
      <Field label="Birth year" value={year} onChange={setYear} placeholder="For example 1995" />
      <Txt v="label" c="ink2" style={{ marginTop: space[4], marginBottom: space[2] }}>Sex, for the body fat formula</Txt>
      <Segmented items={['Male', 'Female']} value={sex} onChange={setSex} h={44} />
      <Txt v="label" c="ink2" style={{ marginTop: space[4], marginBottom: space[2] }}>Units</Txt>
      <Segmented items={['kg', 'lb']} value={unit} onChange={setUnit} h={44} />
      <Field
        label="Goal weight"
        value={goal}
        onChange={setGoal}
        unit={lb ? 'lb' : 'kg'}
        decimal
        optional
        placeholder="Add later if you like"
        hint={`${healthy ? `Healthy for ${h} cm: ${healthy[0]} to ${healthy[1]} ${lb ? 'lb' : 'kg'}. ` : ''}You can set or change this later from Home.`}
      />
      <BottomActions>
        <Button
          label="Continue"
          disabled={!valid}
          onPress={() => {
            s.setProfile({ heightCm: h, birthYear: y, sex: sex === 0 ? 'male' : 'female' });
            s.setUnit(unit === 0 ? 'kg' : 'lb');
            if (goalKg !== undefined) s.setGoal(Math.round(goalKg * 10) / 10);
            router.push('/onboarding/health');
          }}
        />
      </BottomActions>
    </Ground>
  );
}
