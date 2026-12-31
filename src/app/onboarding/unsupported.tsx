import { router } from 'expo-router';
import { MessageScreen } from '../../components/MessageScreen';
import { APP } from '../../brand';

export default function PairUnsupported() {
  return (
    <MessageScreen
      title="Pair your scale"
      icon="alert"
      heading={`${APP} doesn’t recognise this scale`}
      sub={`${APP} is built for one scale model for now, and the scale it can hear talks differently.`}
      tips={['Step on the scale so it wakes up, then scan again.', "Close the scale maker’s own app, it can hold on to the scale.", 'Other scale models may be added later.']}
      primary={{ label: 'Scan again', onPress: () => router.replace('/onboarding/pair') }}
      secondary={{ label: 'Back', onPress: () => router.back() }}
    />
  );
}
