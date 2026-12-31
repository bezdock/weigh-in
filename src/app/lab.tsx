import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import BleManager from 'react-native-ble-manager';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { pauseListener } from '../scale/listener';
import ScaleCapture, { type CaptureRecord } from '../../modules/scale-capture';
import { askBluetoothPermissions } from '../lab/permissions';
import { connectAndListen, describe, toAdvertisement, type Connected, type LogLine } from '../lab/lab';
import { fromHex, fullUuid, toHex } from '../scale/hex';
import { yourScale } from '../scale/drivers/yourScale';
import type { Advertisement, DriverSession } from '../scale/types';
import { useTheme } from '../theme/ThemeProvider';
import { Button, Divider, Ground, Pill, SectionLabel, Soft, Txt } from '../ui/kit';
import { Icon } from '../ui/icons';
import { APP } from '../brand';
import { radius, size, space } from '../theme/tokens';

/**
 * Scale test screen. It finds the scale, connects, logs every packet and runs the two
 * closed-app capture tests, so the real driver can be confirmed against the real scale.
 */
export default function Lab() {
  const { t } = useTheme();
  const [ready, setReady] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [found, setFound] = useState<Record<string, Advertisement>>({});
  const [conn, setConn] = useState<Connected | null>(null);
  const [live, setLive] = useState<string>('');
  const [lines, setLines] = useState<LogLine[]>([]);
  const [bg, setBg] = useState<{ events: string; captures: CaptureRecord[] }>({ events: '', captures: [] });
  const session = useRef<DriverSession | null>(null);

  const log = (text: string) => setLines((l) => [...l.slice(-400), { t: Date.now(), text }]);

  useEffect(() => {
    pauseListener(true);
    BleManager.start({ showAlert: false }).catch((e) => log(`start failed: ${String(e)}`));
    const subs = [
      BleManager.onDiscoverPeripheral((p) => {
        const a = toAdvertisement(p);
        setFound((f) => ({ ...f, [a.id]: a }));
      }),
      BleManager.onStopScan(() => setScanning(false)),
      BleManager.onDisconnectPeripheral((e) => {
        log(`disconnected ${e.peripheral}`);
        const r = session.current?.finish(Date.now());
        if (r) log(`reading on disconnect: ${r.weightKg.toFixed(2)} kg${r.impedanceOhm ? `, ${r.impedanceOhm} ohm` : ''}`);
        setConn(null);
      }),
      BleManager.onDidUpdateValueForCharacteristic((e) => {
        const bytes = new Uint8Array(e.value);
        const hex = toHex(bytes);
        const isDriverChar = fullUuid(e.characteristic) === yourScale.notify;
        const evs = isDriverChar && session.current ? session.current.push(bytes, Date.now()) : [];
        log(`rx ${fullUuid(e.characteristic).slice(4, 8)} ${hex}${evs.length ? '  ' + evs.map(describe).join('; ') : ''}`);
        for (const ev of evs) if (ev.kind === 'live' || ev.kind === 'stable') setLive(`${ev.weightKg.toFixed(2)} kg`);
      }),
    ];
    return () => {
      subs.forEach((s) => s.remove());
      pauseListener(false);
    };
  }, []);

  const allow = async () => {
    const ok = await askBluetoothPermissions();
    setReady(ok);
    log(ok ? 'Bluetooth permissions allowed' : 'Bluetooth permissions not allowed');
  };

  const scan = async () => {
    setFound({});
    setScanning(true);
    log('scanning for 15 seconds');
    await BleManager.scan({ seconds: 15 }).catch((e) => {
      log(`scan failed: ${String(e)}`);
      setScanning(false);
    });
  };

  const connect = async (a: Advertisement) => {
    await BleManager.stopScan().catch(() => {});
    log(`device ${a.id} name ${a.name ?? '(none)'} rssi ${a.rssi} services ${a.serviceUUIDs.join(',') || '(none)'} manufacturer ${a.manufacturerHex ?? '(none)'}`);
    session.current = yourScale.session();
    try {
      setConn(await connectAndListen(a, log));
      log('step on the scale now');
    } catch (e) {
      log(`connect failed: ${String(e)}`);
    }
  };

  const useForBackground = (a: Advertisement) => {
    ScaleCapture?.setConfig(a.id, yourScale.service, yourScale.notify, yourScale.listenSeconds);
    log(`background tests will use ${a.id}`);
  };

  const pairForPresence = async () => {
    try {
      const p = await BleManager.companionScan([yourScale.service], { single: true });
      if (!p) return log('pairing cancelled');
      log(`paired with ${p.id}`);
      ScaleCapture?.setConfig(p.id, yourScale.service, yourScale.notify, yourScale.listenSeconds);
      log(ScaleCapture?.startPresence(p.id) ? 'presence watch on' : 'presence watch failed');
    } catch (e) {
      log(`pairing failed: ${String(e)}`);
    }
  };

  const refreshBg = () => {
    const events = ScaleCapture?.readEvents() ?? '';
    const captures = (ScaleCapture?.readCaptures() ?? '')
      .split('\n')
      .filter(Boolean)
      .map((l) => JSON.parse(l) as CaptureRecord);
    setBg({ events, captures });
  };

  const decodeCapture = (c: CaptureRecord) => {
    const s = yourScale.session();
    const out: string[] = [];
    for (const p of c.packets) if (fullUuid(p.char) === yourScale.notify) out.push(...s.push(fromHex(p.hex), p.t).filter((e) => e.kind === 'done').map(describe));
    const end = s.finish(c.t);
    if (end) out.push(describe({ kind: 'done', reading: end }));
    return out.length ? out.join('; ') : 'no reading decoded';
  };

  const share = async () => {
    refreshBg();
    const devices = Object.values(found)
      .map((a) => `${a.id} | ${a.name ?? ''} | rssi ${a.rssi} | services ${a.serviceUUIDs.join(',')} | mfr ${a.manufacturerHex ?? ''}`)
      .join('\n');
    const text = [
      `${APP} scale test log, ${new Date().toISOString()}, Android ${Platform.Version}`,
      '',
      '== Devices seen',
      devices,
      '',
      '== Session',
      ...lines.map((l) => `${new Date(l.t).toISOString()} ${l.text}`),
      '',
      '== Background events',
      ScaleCapture?.readEvents() ?? '(module not available)',
      '',
      '== Background captures',
      ScaleCapture?.readCaptures() ?? '',
    ].join('\n');
    const f = new File(Paths.cache, 'scale-test.txt');
    if (f.exists) f.delete();
    f.create();
    f.write(text);
    await Sharing.shareAsync(f.uri, { mimeType: 'text/plain', dialogTitle: 'Send the scale test log' });
  };

  const devices = Object.values(found).sort((a, b) => Number(!!yourScale.matches(b)) - Number(!!yourScale.matches(a)) || b.rssi - a.rssi);

  return (
    <Ground scroll>
      <Txt v="headline">Scale test</Txt>
      <Txt c="ink2" style={{ marginTop: space[2] }}>
        This screen finds your scale, records what it sends and checks whether readings can be caught with {APP} closed.
      </Txt>

      <SectionLabel>1. Allow Bluetooth</SectionLabel>
      <Button label={ready ? 'Allowed' : 'Allow Bluetooth'} kind={ready ? 'soft' : 'primary'} onPress={allow} />

      <SectionLabel>2. Step on the scale, then find it</SectionLabel>
      <Button label={scanning ? 'Scanning…' : 'Find scale'} disabled={!ready || scanning} onPress={scan} />
      {devices.length > 0 && (
        <Soft style={{ marginTop: space[3], paddingHorizontal: space[4] }}>
          {devices.slice(0, 12).map((a, i) => {
            const likely = yourScale.matches(a);
            return (
              <View key={a.id}>
                {i > 0 && <Divider />}
                <Pressable onPress={() => connect(a)} onLongPress={() => useForBackground(a)} style={{ paddingVertical: space[3], flexDirection: 'row', gap: space[3], alignItems: 'center' }}>
                  <View style={{ width: size.tile, height: size.tile, borderRadius: radius.tile, backgroundColor: likely ? t.accentSoft : t.seg, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="scale" color={likely ? t.accentText : t.muted} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Txt style={{ fontFamily: 'Inter_600SemiBold' }} numberOfLines={1}>
                      {a.name ?? 'No name'}
                    </Txt>
                    <Txt v="caption" c="muted" numberOfLines={1}>
                      {likely ? 'Likely your scale' : `${a.rssi} dBm`}, {a.id}
                    </Txt>
                  </View>
                  <Pill color={likely ? 'accentText' : 'muted'} bg={likely ? 'accentSoft' : 'seg'}>
                    Connect
                  </Pill>
                </Pressable>
              </View>
            );
          })}
        </Soft>
      )}
      <Txt v="caption" c="muted" style={{ marginTop: space[2] }}>
        Tap to connect. Long-press to use that scale for the background tests.
      </Txt>

      <SectionLabel>3. Stay on the scale until it finishes</SectionLabel>
      <Soft style={{ padding: space[5], alignItems: 'center' }}>
        <Txt v="metric">{live || '––'}</Txt>
        <Txt v="caption" c="muted" style={{ marginTop: space[1] }}>
          {conn ? `Connected to ${conn.id}${conn.driver ? '' : ', not recognised'}` : 'Not connected'}
        </Txt>
      </Soft>

      <SectionLabel>4. Background tests</SectionLabel>
      {ScaleCapture ? (
        <View style={{ gap: space[3] }}>
          <Button kind="soft" label="Way 1: start background scan" onPress={() => log(ScaleCapture!.startScanWake() ? 'background scan on' : 'background scan failed, see events')} />
          <Button kind="soft" label="Way 2: pair for background" onPress={pairForPresence} />
          <Button kind="soft" label="Battery: Never sleeping apps" onPress={() => ScaleCapture!.openNeverSleepingApps()} />
          <Button kind="soft" label="Battery: no optimisation" onPress={() => ScaleCapture!.requestIgnoreBatteryOptimizations()} />
          <Txt v="caption" c="muted">
            Then close {APP}, lock the phone and step on the scale. Open {APP} again and tap Show background results.
          </Txt>
          <Button kind="soft" label="Show background results" onPress={refreshBg} />
          {bg.captures.map((c) => (
            <Soft key={c.t} style={{ padding: space[4] }}>
              <Txt v="label">
                {new Date(c.t).toLocaleString()}, {c.source}
              </Txt>
              <Txt v="caption" c="ink2">
                {c.packets.length} packets: {decodeCapture(c)}
              </Txt>
            </Soft>
          ))}
          {bg.events ? (
            <Soft style={{ padding: space[4] }}>
              <Txt v="caption" c="ink2">
                {bg.events.split('\n').slice(-30).join('\n')}
              </Txt>
            </Soft>
          ) : null}
        </View>
      ) : (
        <Txt c="muted">Background tests run on Android only.</Txt>
      )}

      <SectionLabel>5. Send the log</SectionLabel>
      <Button label="Share log" onPress={share} />
      <Button kind="text" label="Clear background log" onPress={() => { ScaleCapture?.clearLogs(); refreshBg(); }} />

      <SectionLabel>Live log</SectionLabel>
      <Soft style={{ padding: space[4] }}>
        <Txt v="caption" c="ink2">
          {lines.slice(-40).map((l) => `${new Date(l.t).toLocaleTimeString()} ${l.text}`).join('\n') || 'Nothing yet'}
        </Txt>
      </Soft>
    </Ground>
  );
}
