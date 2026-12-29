#!/usr/bin/env python3
"""Walks the Orbit Demo app on an emulator through the main flow, taking a screenshot at each stop.

Finds buttons by their visible text (or accessibility label) in a uiautomator dump and taps them, so it
drives the real app the way a person would. Fails if a step's text never shows up or the app dies.
Usage: walk.py <package> <out-dir>
"""
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET

PKG, OUT = sys.argv[1], sys.argv[2]
shots = []


def adb(*a, out=False):
    r = subprocess.run(['adb', *a], capture_output=True)
    return r.stdout if out else r.returncode


def nodes():
    for _ in range(3):
        adb('shell', 'uiautomator', 'dump', '/sdcard/ui.xml')
        xml = adb('exec-out', 'cat', '/sdcard/ui.xml', out=True)
        try:
            return list(ET.fromstring(xml).iter('node'))
        except ET.ParseError:
            time.sleep(1)
    return []


SCREEN_H = int(re.findall(rb'(\d+)x(\d+)', adb('shell', 'wm', 'size', out=True))[-1][1])


def find(label, exact=True, last=False):
    """Centre of the first on-screen node with this text or label. Off-screen list rows are skipped."""
    for n in (reversed(nodes()) if last else nodes()):
        for k in ('text', 'content-desc'):
            v = n.get(k) or ''
            if (v == label) if exact else (label in v):
                b = list(map(int, re.findall(r'\d+', n.get('bounds'))))
                x, y = (b[0] + b[2]) // 2, (b[1] + b[3]) // 2
                if 0 < y < SCREEN_H - 120:
                    return x, y
    return None


def wait_for(label, timeout=20, exact=True, last=False):
    end = time.time() + timeout
    while time.time() < end:
        dismiss_system_dialogs()
        p = find(label, exact, last)
        if p:
            return p
        time.sleep(0.7)
    shot('FAILED-' + re.sub(r'\W+', '-', label))
    alive()
    raise SystemExit(f'::error title=Walk::"{label}" never showed up')


def tap(label, timeout=20, exact=True, last=False):
    x, y = wait_for(label, timeout, exact, last)
    adb('shell', 'input', 'tap', str(x), str(y))
    time.sleep(1.2)


def dismiss_system_dialogs():
    """The emulator itself sometimes shows "Pixel Launcher isn't responding". That's not our app: wait it out."""
    for n in nodes():
        if "isn't responding" in (n.get('text') or '') or "isn’t responding" in (n.get('text') or ''):
            p = find('Wait')
            if p:
                adb('shell', 'input', 'tap', str(p[0]), str(p[1]))
                time.sleep(1)
            return


def scroll_tap(label, exact=True):
    """Scrolls down until the label shows, then taps it."""
    for _ in range(6):
        if find(label, exact):
            return tap(label, 5, exact)
        adb('shell', 'input', 'swipe', '540', '1700', '540', '900', '400')
        time.sleep(0.8)
    tap(label, 3, exact)


def shot(name):
    path = f'{OUT}/{len(shots) + 1:02d}-{name}.png'
    with open(path, 'wb') as f:
        f.write(adb('exec-out', 'screencap', '-p', out=True))
    shots.append(path)
    print(f'shot {path}', flush=True)


def alive():
    pid = adb('shell', 'pidof', PKG, out=True).strip()
    if not pid:
        raise SystemExit('::error title=Walk::the app is not running')


def back():
    adb('shell', 'input', 'keyevent', '4')
    time.sleep(1.2)


adb('shell', 'monkey', '-p', PKG, '-c', 'android.intent.category.LAUNCHER', '1')
wait_for('Get started', 40)
shot('welcome')
tap('Get started')
wait_for('Continue')
time.sleep(1.5)
shot('profile-keyboard')
back()  # closes the keyboard opened by the height field
tap('For example 1995')
adb('shell', 'input', 'text', '1995')
time.sleep(0.5)
back()
shot('profile')
tap('Continue')
wait_for('Not now')
shot('health')
tap('Not now')
wait_for('Pair', 15)
shot('pair-found')
tap('Pair')
wait_for('Done')
shot('auto-add')
tap('Done')
wait_for('Step on scale')
shot('first-run')
tap('Step on scale')
time.sleep(2.6)
shot('home-live-counting')
time.sleep(2.0)
shot('home-live-measuring')
wait_for('Not me', 15)
shot('home-added')
time.sleep(4.5)
shot('home-saved')
tap('Demo panel', exact=True)
wait_for('Fill 30 days of history')
shot('demo-panel')
tap('Fill 30 days of history')
wait_for('Your body today')
shot('home-with-history')
tap('Trends')
wait_for('Weigh-ins')
shot('trends')
tap('History')
time.sleep(1.5)
shot('history')
tap('Home')
tap('Weigh in manually')
time.sleep(3.2)
shot('weigh-reading')
wait_for('Reading saved', 20)
shot('weigh-done')
tap('Done', last=True)  # the button, not the screen title
tap('Settings')
scroll_tap('lb')
shot('settings-lb')
back()
time.sleep(1)
shot('home-in-lb')
if find(' kg', exact=False):
    raise SystemExit('::error title=Walk::Home still shows kg after switching to lb')
tap('Settings')
scroll_tap('kg')
back()
tap('Demo panel')
scroll_tap('Bluetooth is off')
scroll_tap('Scale can’t be found')
back()
tap('Weigh in manually')
wait_for('Bluetooth is off', 10)
shot('weigh-bluetooth-off')
tap('Turn on Bluetooth')
wait_for('Couldn’t find your scale', 15)
shot('weigh-not-found')
tap('Pair a different scale')
wait_for('Not recognised', 10)
shot('pair-not-recognised')
alive()
print(f'::notice title=Walk::{len(shots)} screens, app still running')
