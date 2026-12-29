import { router } from 'expo-router';
import { MessageScreen } from '../components/MessageScreen';

export default function AutoUnsupported() {
  return (
    <MessageScreen
      title="Auto-add"
      icon="auto"
      heading="Keep Orbit open to weigh in"
      sub="Your scale only talks to an app that’s open, so readings can’t add themselves in the background on this phone."
      tips={[
        'Open Orbit, then step on. The reading starts by itself, no tap needed.',
        "Keep Orbit on your home screen dock so it’s one tap away.",
        'Missed one? The scale button on Home weighs you in by hand.',
      ]}
      primary={{ label: 'Got it', onPress: () => router.replace('/') }}
      secondary={{ label: 'Test my scale again', onPress: () => router.push('/weigh') }}
    />
  );
}
