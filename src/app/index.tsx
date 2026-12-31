import { Redirect } from 'expo-router';

/** The first test build opens straight on the scale test. Orbit's Home replaces this later. */
export default function Index() {
  return <Redirect href="/lab" />;
}
