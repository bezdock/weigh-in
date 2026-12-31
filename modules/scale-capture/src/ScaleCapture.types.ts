/** One line of the capture file the native worker writes. */
export interface CaptureRecord {
  t: number;
  source: 'scan-wake' | 'companion' | 'manual';
  address: string;
  packets: { t: number; char: string; hex: string }[];
}
