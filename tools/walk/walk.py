#!/usr/bin/env python3
"""Walks the Thulas Demo app on an emulator like a person would, and checks every screen's layout.

For each screen it takes a screenshot at the top, while scrolling, and at the end of the scroll, and checks:
  - text or buttons running off the screen edges (outside horizontal carousels)
  - text or buttons overlapping each other
  - text spilling out of its box
  - at the end of a scroll, content still hidden under the floating tab bar or other overlays
Taps go by visible text or accessibility label. Fails if a step never shows up, the app dies, or any check
finds a problem. Usage: walk.py <package> <out-dir> <config-name>
"""
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET

PKG, OUT, CONFIG = sys.argv[1], sys.argv[2], sys.argv[3]
shots, issues = [], []


def adb(*a, out=False):
    r = subprocess.run(['adb', *a], capture_output=True)
    return r.stdout if out else r.returncode


def screen_size():
    w, h = re.findall(rb'(\d+)x(\d+)', adb('shell', 'wm', 'size', out=True))[-1]
    return int(w), int(h)


SW, SH = screen_size()


def dump():
    for _ in range(4):
        adb('shell', 'uiautomator', 'dump', '/sdcard/ui.xml')
        xml = adb('exec-out', 'cat', '/sdcard/ui.xml', out=True)
        try:
            return ET.fromstring(xml)
        except ET.ParseError:
            time.sleep(1)
    return ET.fromstring('<hierarchy/>')


def bounds(n):
    b = list(map(int, re.findall(r'-?\d+', n.get('bounds', '[0,0][0,0]'))))
    return b if len(b) == 4 else [0, 0, 0, 0]


def nodes():
    return list(dump().iter('node'))


def dismiss_system_dialogs(ns):
    for n in ns:
        if re.search(r"isn.t responding", n.get('text') or ''):
            for m in ns:
                if (m.get('text') or '') == 'Wait':
                    x0, y0, x1, y1 = bounds(m)
                    adb('shell', 'input', 'tap', str((x0 + x1) // 2), str((y0 + y1) // 2))
                    time.sleep(1)
            return True
    return False


def find(label, exact=True, last=False):
    """Centre of an on-screen node with this text or label. Off-screen list rows are skipped."""
    ns = nodes()
    if dismiss_system_dialogs(ns):
        ns = nodes()
    for n in (reversed(ns) if last else ns):
        for k in ('text', 'content-desc'):
            v = n.get(k) or ''
            if (v == label) if exact else (label in v):
                x0, y0, x1, y1 = bounds(n)
                x, y = (x0 + x1) // 2, (y0 + y1) // 2
                if 0 < y < SH - 60 and 0 < x < SW:
                    return x, y
    return None


def wait_for(label, timeout=20, exact=True, last=False):
    end = time.time() + timeout
    while time.time() < end:
        p = find(label, exact, last)
        if p:
            return p
        time.sleep(0.6)
    shot('FAILED-' + re.sub(r'\W+', '-', label), verify=False)
    alive()
    fail(f'"{label}" never showed up')


def tap(label, timeout=20, exact=True, last=False):
    x, y = wait_for(label, timeout, exact, last)
    adb('shell', 'input', 'tap', str(x), str(y))
    time.sleep(1.2)


def swipe_up(fraction=0.45):
    x = SW // 2
    adb('shell', 'input', 'swipe', str(x), str(int(SH * 0.72)), str(x), str(int(SH * (0.72 - fraction))), '450')
    time.sleep(1.0)


def to_top():
    """Swipes down until the screen stops changing. Four fixed swipes weren't always enough to climb
    back up a long list (History's 31 readings on the wide phone), which left later steps lost."""
    x = SW // 2
    seen = None
    for _ in range(12):
        for _ in range(2):
            adb('shell', 'input', 'swipe', str(x), str(int(SH * 0.3)), str(x), str(int(SH * 0.85)), '200')
        time.sleep(0.8)
        now = [(n.get('text'), n.get('content-desc'), n.get('bounds')) for n in nodes()]
        if now == seen:
            return
        seen = now


def scroll_tap(label, exact=True, last=False):
    """Scrolls until the label is on screen and clear of the system buttons, then taps it."""
    for _ in range(8):
        p = find(label, exact, last)
        if p and p[1] < SH * 0.86:
            return tap(label, 5, exact, last)
        swipe_up(0.3)
    tap(label, 3, exact, last)


def fail(msg):
    print(f'::error title=Walk ({CONFIG})::{msg}', flush=True)
    report()
    raise SystemExit(1)


def alive():
    if not adb('shell', 'pidof', PKG, out=True).strip():
        fail('the app is not running')


# ---------- layout checks ----------

NAV_LABELS = {'Home', 'Trends', 'History'}
STEPON_LABELS = set()


def overlay_by_label(n):
    """The floating bars, known by their labels and place, when their testID is not in the dump."""
    label = ((n.get('text') or '').strip() or (n.get('content-desc') or '').strip())
    if not label or n.get('bounds') is None:
        return None
    x0, y0, x1, y1 = bounds(n)
    if label in NAV_LABELS and y0 > SH * 0.75:
        return 'overlay-nav'
    if label in STEPON_LABELS and y0 > SH * 0.6:
        return 'overlay-stepon'
    if label == 'DEMO' and y1 < SH * 0.12:
        return 'overlay-demotag'
    return None


def scroll_find(label, exact=True, tries=8):
    """Scrolls down until the label is on screen; fails like wait_for if it never is."""
    for _ in range(tries):
        p = find(label, exact)
        if p:
            return p
        swipe_up(0.3)
    return wait_for(label, 3, exact)


def tap_clear(label, exact=True, tries=8, below=0.72):
    """Scrolls until the label sits above the tab bar (or, with below, the system buttons), then taps it."""
    for _ in range(tries):
        p = find(label, exact)
        if p and p[1] < SH * below:
            adb('shell', 'input', 'tap', str(p[0]), str(p[1]))
            time.sleep(1.2)
            return
        swipe_up(0.3)
    fail(f'"{label}" never came above the tab bar')


def tree_info(root):
    """Each interesting node with its bounds, overlay membership and whether it sits in a horizontal carousel."""
    out = []

    def walk(n, overlay, carousel, ancestors):
        rid = n.get('resource-id') or ''
        cls = n.get('class') or ''
        overlay = overlay or (rid if rid.startswith('overlay') else None) or overlay_by_label(n)
        carousel = carousel or ('HorizontalScrollView' in cls and bounds(n))
        text = (n.get('text') or '').strip()
        desc = (n.get('content-desc') or '').strip()
        clickable = n.get('clickable') == 'true'
        if n.tag == 'node' and (text or (clickable and desc)):
            out.append({'n': n, 'label': text or desc, 'b': bounds(n), 'overlay': overlay, 'carousel': carousel, 'anc': list(ancestors)})
        for c in n:
            walk(c, overlay, carousel, ancestors + [n])

    walk(root, None, None, [])
    return out


def inter(a, b):
    w = min(a[2], b[2]) - max(a[0], b[0])
    h = min(a[3], b[3]) - max(a[1], b[1])
    return max(0, w) * max(0, h)


def visible(b):
    return b[3] > 0 and b[1] < SH and b[2] > b[0] and b[3] > b[1]


ACCENT = (0xD3, 0x42, 0x0A)


def density():
    out = adb('shell', 'wm', 'density', out=True).decode()
    m = re.findall(r'(\d+)', out)
    return int(m[-1]) / 160 if m else 2.625


DP = density()


def keyboard_top():
    """Top edge of the on-screen keyboard in pixels, or None when it is hidden. Text under it is hidden too."""
    im = adb('shell', 'dumpsys', 'input_method', out=True)
    if b'mInputShown=true' not in im:
        return None
    win = adb('shell', 'dumpsys', 'window', 'InputMethod', out=True)
    tops = [int(y0) for x0, y0, x1, y1 in re.findall(rb'[fF]rame=\[(\d+),(\d+)\]\[(\d+),(\d+)\]', win) if int(y1) - int(y0) > 100 and int(y0) > 0]
    return min(tops) if tops else None


def crowding(png, items):
    """Text that touches a drawn orange shape (the ring, its end caps, progress bars). The layout dump can't
    see shapes drawn with SVG, so this looks at the screenshot: a band 4 dp wide around each piece of text
    should hold no ring orange, unless the text sits on an orange fill (a button), where the whole band is orange."""
    from PIL import Image
    im = Image.open(png).convert('RGB')
    px = im.load()
    W, H = im.size
    band = max(2, round(4 * DP))
    # The tab bar floats over the scrolling content, so text that has scrolled behind it is hidden and
    # the dump still lists it. Skip anything that reaches into the bar.
    tabs = [i['b'][1] for i in items if i['label'].strip() in ('Home', 'Trends', 'History') and i['b'][1] > H * 0.7]
    bar_top = min(tabs) - round(16 * DP) if len(tabs) >= 3 else H
    kb = keyboard_top()
    if kb is not None:
        bar_top = min(bar_top, kb)
    # Floating bars (the added toast, Undo) cover whatever scrolls under them, so text there is hidden.
    groups = {}
    for i in items:
        if i['overlay'] and i['overlay'] not in ('overlay-demotag', 'overlay-nav'):
            g = groups.setdefault(i['overlay'], list(i['b']))
            g[0], g[1], g[2], g[3] = min(g[0], i['b'][0]), min(g[1], i['b'][1]), max(g[2], i['b'][2]), max(g[3], i['b'][3])
    pad = round(16 * DP)
    covered = [(g[0] - pad, g[1] - pad, g[2] + pad, g[3] + pad) for g in groups.values()]
    orange = lambda c: abs(c[0] - ACCENT[0]) + abs(c[1] - ACCENT[1]) + abs(c[2] - ACCENT[2]) < 60
    out = []
    for i in items:
        if not i['label'].strip() or i['overlay']:
            continue
        x0, y0, x1, y1 = i['b']
        # text scrolled up under the status bar, or the soft fade below it (status bar + 16 dp), is hidden there too
        if x1 - x0 < 4 or y1 - y0 < 4 or y1 > bar_top or y0 < round(64 * DP):
            continue
        if any(x0 < c[2] and x1 > c[0] and y0 < c[3] and y1 > c[1] for c in covered):
            continue
        # text on an orange fill (the selected chip, a button) is meant to touch it
        inside = [orange(px[x, y]) for y in range(y0, min(H, y1), 3) for x in range(x0, min(W, x1), 3)]
        if inside and sum(inside) / len(inside) > 0.3:
            continue
        hits = total = 0
        for y in range(max(0, y0 - band), min(H, y1 + band), 2):
            for x in range(max(0, x0 - band), min(W, x1 + band), 2):
                if x0 <= x < x1 and y0 <= y < y1:
                    continue
                total += 1
                if orange(px[x, y]):
                    hits += 1
        if total and 0.01 < hits / total < 0.6 and hits >= 3:
            out.append(f'"{i["label"][:40]}" is closer than 4 dp to an orange shape')
    return out


def check(screen, at_end, png=None):
    root = dump()
    items = [i for i in tree_info(root) if visible(i['b'])]
    pkg_nodes = [i for i in items if i['n'].get('package') == PKG]
    problems = []
    for i in pkg_nodes:
        b = i['b']
        if not i['carousel'] and (b[0] < -2 or b[2] > SW + 2):
            problems.append(f'"{i["label"][:40]}" runs off the screen edge')
        # text spilling out of its parent box (stop at scroll views, whose content is meant to extend)
        for p in reversed(i['anc'][-3:]):
            cls = p.get('class') or ''
            if 'ScrollView' in cls:
                break
            pb = bounds(p)
            if pb[2] - pb[0] > 0 and (b[0] < pb[0] - 3 or b[2] > pb[2] + 3):
                problems.append(f'"{i["label"][:40]}" spills out of its box')
                break
    for x, a in enumerate(pkg_nodes):
        for b in pkg_nodes[x + 1:]:
            if a['n'] in b['anc'] or b['n'] in a['anc']:
                continue
            ov = inter(a['b'], b['b'])
            if not ov:
                continue
            small = min((a['b'][2] - a['b'][0]) * (a['b'][3] - a['b'][1]), (b['b'][2] - b['b'][0]) * (b['b'][3] - b['b'][1])) or 1
            if ov / small < 0.15:
                continue
            if bool(a['overlay']) != bool(b['overlay']):
                # Content passing under a floating bar is fine while scrolling, not once the scroll has ended.
                over = a['overlay'] or b['overlay']
                if at_end and over not in ('overlay-demotag', 'overlay-toast'):
                    content = a if not a['overlay'] else b
                    problems.append(f'"{content["label"][:40]}" is hidden under {over.replace("overlay-", "the ")}')
                continue
            if a['overlay'] and b['overlay'] and a['overlay'] != b['overlay']:
                problems.append(f'"{a["label"][:30]}" and "{b["label"][:30]}" overlap')
                continue
            problems.append(f'"{a["label"][:30]}" and "{b["label"][:30]}" overlap')
    # The app names Health Connect only; other health apps are the person's choice.
    for i in pkg_nodes:
        if 'Samsung Health' in i['label']:
            problems.append(f'"{i["label"][:40]}" names Samsung Health')
    if png:
        problems += crowding(png, pkg_nodes)
    for p in sorted(set(problems)):
        issues.append(f'{screen}: {p}')


def shot(name, verify=True, at_end=False):
    path = f'{OUT}/{len(shots) + 1:02d}-{name}.png'
    with open(path, 'wb') as f:
        f.write(adb('exec-out', 'screencap', '-p', out=True))
    shots.append(path)
    print(f'shot {path}', flush=True)
    if verify:
        check(name, at_end, path)


def screen(name, scroll=True):
    """Top, middle and end of a screen, with checks at each. Ends scrolled back to the top."""
    shot(name)
    if not scroll:
        return
    before = None
    for k in range(10):
        swipe_up()
        now = ET.tostring(dump())
        if now == before:
            break
        before = now
        if k == 0:
            shot(name + '-scrolled')
    shot(name + '-end', at_end=True)
    to_top()


def report():
    for i in issues:
        print(f'::warning title=Layout ({CONFIG})::{i}', flush=True)
    print(f'{len(issues)} layout problems, {len(shots)} screenshots', flush=True)


def back():
    adb('shell', 'input', 'keyevent', '4')
    time.sleep(1.2)


def readings_count():
    for n in nodes():
        m = re.fullmatch(r'(\d+) readings', n.get('text') or '')
        if m:
            return int(m.group(1))
    return None


# ---------- the walk ----------
# The app icon in the launcher's app list, then the splash right after launch.
adb('shell', 'input', 'keyevent', 'KEYCODE_HOME')
time.sleep(1.5)
adb('shell', 'input', 'swipe', str(SW // 2), str(int(SH * 0.85)), str(SW // 2), str(int(SH * 0.2)), '300')
time.sleep(2)
shot('launcher-app-icon', verify=False)
adb('shell', 'input', 'keyevent', 'KEYCODE_HOME')
time.sleep(1)
adb('shell', 'monkey', '-p', PKG, '-c', 'android.intent.category.LAUNCHER', '1')
time.sleep(0.4)
shot('splash', verify=False)
# Right after boot the launcher can swallow the first launch; start the app again if nothing came up.
for _ in range(30):
    if find('Get started'):
        break
    time.sleep(1)
else:
    adb('shell', 'monkey', '-p', PKG, '-c', 'android.intent.category.LAUNCHER', '1')
wait_for('Get started', 40)
screen('welcome')
tap('Get started')
wait_for('Continue')
for _ in range(3):
    if find('1995'):
        break
    p = find('For example 1995')
    if p:
        adb('shell', 'input', 'tap', str(p[0]), str(p[1]))
        time.sleep(1.2)
    # Clear what an earlier try left, so a retry can't append (a run typed 19959 and Continue stayed blocked).
    adb('shell', 'input', 'keyevent', 'KEYCODE_MOVE_END', *['KEYCODE_DEL'] * 6)
    adb('shell', 'input', 'text', '1995')
    time.sleep(1.5)
shot('profile-typing')  # keyboard open: Continue must still be reachable
back()
screen('profile')
tap('Continue')
wait_for('Not now')
screen('health')
scroll_tap('Not now')
wait_for('Pair', 15)
screen('pair-found')
tap('Pair')
wait_for('Done')
screen('auto-add')
# The screen title also reads Done; the button is the last match.
scroll_tap('Done', last=True)
wait_for('Readings add themselves')
screen('first-run')
tap('Demo app. Open the demo panel')
wait_for('Weigh-ins')
tap('Step on scale')
time.sleep(2.6)
shot('home-live-counting', verify=False)
time.sleep(2.0)
shot('home-live-measuring')
wait_for('Not me', 15)
shot('home-added')
time.sleep(4.5)
screen('home-one-reading')
tap('Demo app. Open the demo panel')
wait_for('Weigh-ins')
screen('demo-panel')
scroll_find('Fill 30 days of history')
tap('Fill 30 days of history')
wait_for('Last 30 days')
screen('home-with-history')
# The walk's setup leaves the goal blank, so Home offers to set one.
tap('Set a goal', exact=False)
wait_for('Goal weight')
# A sheet over Home: what's behind it is meant to sit under the backdrop.
shot('goal-sheet', verify=False)
tap('Raise by 0.5 kg')
tap('Save goal')
wait_for('to go', 8, exact=False)
shot('home-goal-saved')
to_top()
tap_clear('All 7')
wait_for('Body composition')
screen('all-measurements')
back()
tap('Trends')
wait_for('Trend now')
screen('trends')
tap('1Y')
screen('trends-year', scroll=False)
tap('History')
wait_for('This week')
screen('history')
def visible_row():
    """The first reading row whose middle sits on screen, above the tab bar."""
    for n in nodes():
        if re.match(r'\w{3},? \d+ \w{3}, .* (kg|lb)$', n.get('content-desc') or ''):
            x0, y0, x1, y1 = bounds(n)
            if SH * 0.12 < (y0 + y1) // 2 < SH * 0.7:
                return (x0 + x1) // 2, (y0 + y1) // 2
    fail('no reading row on screen to tap in History')


to_top()
before = readings_count()
if before is None:
    fail('History shows no reading count')
x, y = visible_row()
adb('shell', 'input', 'tap', str(x), str(y))
wait_for('Delete reading')
shot('history-reading-sheet')
tap('Delete reading')
# Each layout dump takes seconds on the emulator, so shoot and tap Undo where it was found, then check.
ux, uy = wait_for('Undo', 5)
shot('history-undo', verify=False)
adb('shell', 'input', 'tap', str(ux), str(uy))
time.sleep(1.5)
if readings_count() != before:
    issues.append(f'history: Undo did not bring the reading back ({readings_count()} vs {before})')
shot('history-after-undo')
x, y = visible_row()
adb('shell', 'input', 'tap', str(x), str(y))
tap('Delete reading')
time.sleep(9)
if find('Undo'):
    issues.append('history: Undo bar still showing after 9 seconds')
if readings_count() != before - 1:
    issues.append(f'history: delete did not stick ({readings_count()} vs {before - 1})')
tap('Add a reading')
time.sleep(3.2)
shot('weigh-reading')
wait_for('Reading saved', 20)
screen('weigh-done')
# The screen title also reads Done; the button is the last match.
scroll_tap('Done', last=True)
tap('Home')
tap('Settings')
screen('settings')
to_top()
tap_clear('lb', below=0.86)
back()
time.sleep(1)
screen('home-in-lb')
if find(' kg', exact=False):
    issues.append('home: still shows kg after switching to lb')
tap('Settings')
to_top()
tap_clear('kg', below=0.86)
back()
tap('Demo app. Open the demo panel')
wait_for('Weigh-ins')
scroll_tap('Bluetooth is off')
scroll_tap('Scale can’t be found')
back()
tap('History')
tap('Add a reading')
wait_for('Bluetooth is off', 10)
screen('weigh-bluetooth-off')
scroll_tap('Turn on Bluetooth')
wait_for('Couldn’t find your scale', 15)
screen('weigh-not-found')
scroll_tap('Pair a different scale')
wait_for('Not recognised', 10)
screen('pair-not-recognised')
alive()
report()
if issues:
    print(f'::error title=Walk ({CONFIG})::{len(issues)} layout problems, listed above')
    raise SystemExit(1)
print(f'::notice title=Walk ({CONFIG})::{len(shots)} screenshots, no layout problems, app still running')
