import { PermissionsAndroid, Platform } from 'react-native';

/** Asks for what scanning, connecting and the capture notification need on this Android version. */
export async function askBluetoothPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const v = Number(Platform.Version);
  const P = PermissionsAndroid.PERMISSIONS;
  const wanted =
    v >= 31
      ? [P.BLUETOOTH_SCAN, P.BLUETOOTH_CONNECT, ...(v >= 33 ? [P.POST_NOTIFICATIONS] : [])]
      : [P.ACCESS_FINE_LOCATION];
  const res = await PermissionsAndroid.requestMultiple(wanted);
  return wanted
    .filter((p) => p !== P.POST_NOTIFICATIONS)
    .every((p) => res[p] === PermissionsAndroid.RESULTS.GRANTED);
}
