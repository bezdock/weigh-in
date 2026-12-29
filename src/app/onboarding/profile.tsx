import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { BottomActions, Headline, Segmented, Steps, TopBar } from '../../components/parts';
import { useOrbit } from '../../data/store';
import { useTheme } from '../../theme/ThemeProvider';
import { font } from '../../theme/tokens';
import { Button, Ground, Txt } from '../../ui/kit';

function Field({ label, value, onChange, unit, placeholder, autoFocus }: { label: string; value: string; onChange: (s: string) => void; unit?: string; placeholder?: string; autoFocus?: boolean }) {
  const { t } = useTheme();
  const [focus, setFocus] = useState(!!autoFocus);
  return (
    <View style={{ marginTop: 14 }}>
      <Txt v="label" c="ink2" style={{ marginBottom: 6, fontFamily: font.bodyMedium }}>{label}</Txt>
      <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, borderRadius: 16, backgroundColor: t.field, borderWidth: focus ? 2 : 1, borderColor: focus ? t.accent : t.edge }}>
        <TextInput
          value={value}
          onChangeText={(s) => onChange(s.replace(/[^0-9]/g, ''))}
          keyboardType="number-pad"
          placeholder={placeholder}
          placeholderTextColor={t.muted}
          autoFocus={autoFocus}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          accessibilityLabel={label}
          style={{ flex: 1, color: t.ink, fontFamily: font.head, fontSize: 18, padding: 0 }}
        />
        {unit ? <Txt c="muted" style={{ fontSize: 14 }}>{unit}</Txt> : null}
      </View>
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
  const valid = h >= 100 && h <= 230 && y >= thisYear - 100 && y <= thisYear - 10;

  return (
    <Ground>
      <TopBar />
      <Steps n={1} />
      <Headline top={14} title="About you" sub="Body fat and BMR use these. Orbit keeps them on this phone." />
      <Field label="Height" value={height} onChange={setHeight} unit="cm" autoFocus />
      <Field label="Birth year" value={year} onChange={setYear} placeholder="For example 1995" />
      <Txt v="label" c="ink2" style={{ marginTop: 14, marginBottom: 6 }}>Sex, for the body fat formula</Txt>
      <Segmented items={['Male', 'Female']} value={sex} onChange={setSex} h={44} />
      <Txt v="label" c="ink2" style={{ marginTop: 14, marginBottom: 6 }}>Units</Txt>
      <Segmented items={['kg', 'lb']} value={unit} onChange={setUnit} h={44} />
      <BottomActions>
        <Button
          label="Continue"
          disabled={!valid}
          onPress={() => {
            s.setProfile({ heightCm: h, birthYear: y, sex: sex === 0 ? 'male' : 'female' });
            s.setUnit(unit === 0 ? 'kg' : 'lb');
            router.push('/onboarding/health');
          }}
        />
      </BottomActions>
    </Ground>
  );
}
