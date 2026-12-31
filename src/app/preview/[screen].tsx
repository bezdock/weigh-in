import { useLocalSearchParams } from 'expo-router';
import { DEMO } from '../../data/store';
import Home from '../index';
import Weigh from '../weigh';

/** Designed states for the screenshot checks. Renders nothing outside the preview build. */
export function generateStaticParams() {
  return ['live', 'added', 'away', 'autooff', 'sync', 'empty', 'weigh-searching', 'weigh-reading', 'weigh-done', 'weigh-error', 'weigh-btoff'].map((screen) => ({ screen }));
}

export default function Preview() {
  const { screen } = useLocalSearchParams<{ screen: string }>();
  if (!DEMO) return null;
  if (screen.startsWith('weigh-')) return <Weigh state={screen.slice(6) as 'searching'} />;
  return <Home />;
}
