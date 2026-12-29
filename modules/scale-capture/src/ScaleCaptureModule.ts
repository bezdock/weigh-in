import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

export interface ScaleCaptureNative {
  setConfig(address: string | null, serviceUuid: string | null, notifyUuid: string | null, listenSeconds: number): void;
  startScanWake(): boolean;
  stopScanWake(): void;
  startPresence(address: string): boolean;
  stopPresence(address: string): void;
  captureNow(address: string): void;
  readEvents(): string;
  readCaptures(): string;
  clearLogs(): void;
  isIgnoringBatteryOptimizations(): boolean;
  requestIgnoreBatteryOptimizations(): boolean;
  openNeverSleepingApps(): boolean;
}

/** Android only. Null elsewhere, so callers can fall back to open-app capture. */
const ScaleCapture: ScaleCaptureNative | null =
  Platform.OS === 'android' ? requireOptionalNativeModule<ScaleCaptureNative>('ScaleCapture') : null;

export default ScaleCapture;
