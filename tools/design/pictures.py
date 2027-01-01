"""Sets each DesignHub screen beside the app's own picture of the same view, in light and dark.

The app's picture comes from the emulator walk (phone-dark-gesture for dark, phone-light-3button for light)
where the walk visits the view, otherwise from the app's own code rendered with Yoga (npm run screens).
Inputs (folders): pictures/dh (<id>-<theme>.png, or <id>~<state>-<theme>.png for a screen's other cases,
from `designhub render --png`), pictures/walk-dark,
pictures/walk-light, pictures/app. Output: pictures/pairs/<id>-<theme>.png, plus small JPEGs printed into
the log between @@SHOT and @@END lines, and a list of screens with no app picture.
Usage: python3 tools/design/pictures.py [pictures]
"""
import base64, glob, io, os, re, sys
from PIL import Image, ImageDraw

ROOT = sys.argv[1] if len(sys.argv) > 1 else 'pictures'
W = 360  # dp width of the target phone

# DesignHub screen id -> the walk's shot name (without its number), or app:<Name> for the Yoga render.
PAIRS = {
    'splash': 'splash', 'welcome': 'welcome', 'profile': 'profile', 'health': 'health',
    'pair~found': 'pair-found', 'pair~not-recognised': 'pair-not-recognised', 'unsupported': 'app:PairUnsupported',
    'auto': 'auto-add', 'auto-unsupported': 'app:AutoUnsupported',
    'home-empty': 'first-run', 'home~live': 'home-live-measuring', 'home~added': 'home-added',
    'home~first': 'home-one-reading', 'home~no-goal': 'home-with-history', 'home': 'home-goal-saved',
    'home~lb': 'home-in-lb', 'home~away': 'app:HomeAway', 'home~sync-paused': 'app:HomeSync',
    'home~auto-off': 'app:HomeAutoOff', 'goal': 'goal-sheet', 'metrics': 'all-measurements',
    'metric': 'app:MetricDetail', 'trends': 'trends', 'trends~year': 'trends-year', 'history': 'history',
    'reading': 'history-reading-sheet', 'history~undo': 'history-undo', 'weigh': 'app:WeighSearching',
    'weigh~reading': 'weigh-reading', 'weigh-done': 'weigh-done', 'weigh-bluetooth-off': 'weigh-bluetooth-off',
    'weigh-not-found': 'weigh-not-found', 'settings': 'settings', 'auto-setup': 'app:AutoSetup',
    'added-toast': 'home-added', 'undo-toast': 'history-undo',
}


def walk_shot(theme, name):
    d = f'{ROOT}/walk-{theme}'
    for f in sorted(glob.glob(f'{d}/*.png')):
        if re.sub(r'^\d+-', '', os.path.basename(f)[:-4]) == name:
            return f
    return None


def app_picture(theme, target):
    if target.startswith('app:'):
        f = f'{ROOT}/app/{target[4:]}{"Light" if theme == "light" else ""}.png'
        return (f, 'App code (Yoga render)') if os.path.exists(f) else (None, None)
    f = walk_shot(theme, target)
    return (f, 'App on the emulator') if f else (None, None)


def fit(path):
    im = Image.open(path).convert('RGB')
    return im.resize((W, round(im.height * W / im.width)))


def label(im, text, dark):
    bar = Image.new('RGB', (im.width, 28), (40, 40, 44) if dark else (230, 228, 224))
    ImageDraw.Draw(bar).text((8, 8), text, fill=(240, 240, 240) if dark else (20, 20, 20))
    out = Image.new('RGB', (im.width, im.height + 28)); out.paste(bar, (0, 0)); out.paste(im, (0, 28))
    return out


os.makedirs(f'{ROOT}/pairs', exist_ok=True)
ids = sorted(os.path.basename(f)[:-len('-light.png')] for f in glob.glob(f'{ROOT}/dh/*-light.png'))
missing, done = [], 0
for sid in ids:
    target = PAIRS.get(sid)
    for theme in ('light', 'dark'):
        dh = f'{ROOT}/dh/{sid}-{theme}.png'
        app, source = app_picture(theme, target) if target else (None, None)
        if not app:
            if theme == 'light': missing.append(sid)
            continue
        a, b = label(fit(dh), f'DesignHub: {sid} ({theme})', theme == 'dark'), label(fit(app), source, theme == 'dark')
        pair = Image.new('RGB', (W * 2 + 8, max(a.height, b.height)), (255, 0, 255))
        pair.paste(a, (0, 0)); pair.paste(b, (W + 8, 0))
        pair.save(f'{ROOT}/pairs/{sid}-{theme}.png')
        small = pair.resize((pair.width // 2 * 2 * 3 // 4, pair.height * 3 // 4))
        buf = io.BytesIO(); small.save(buf, 'JPEG', quality=72)
        print('@@SHOT', f'{sid}-{theme}'); print(base64.b64encode(buf.getvalue()).decode()); print('@@END')
        done += 1
print(f'{done} pairs from {len(ids) - len(missing)} of {len(ids)} screens and cases.')
print('No app picture for (screen~case):', ', '.join(missing) or 'none')
