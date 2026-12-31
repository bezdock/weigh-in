#!/bin/bash
# Exports every screen and designed state with sample data, then renders each to PNG with Yoga,
# the layout engine React Native uses. Output: screens/<Name>.png and screens/<Name>Light.png.
set -e
cd "$(dirname "$0")/../.."
OUT=${1:-screens}
mkdir -p "$OUT"
for th in dark light; do
  EXPO_NO_TELEMETRY=1 RENDER=1 EXPO_PUBLIC_DEMO=1 EXPO_PUBLIC_THEME=$th npx expo export --platform web --output-dir /tmp/thulas-web-$th > /tmp/thulas-export-$th.log 2>&1
done
PAIRS="index.html:Home preview/live.html:HomeLive preview/added.html:HomeAdded preview/away.html:HomeAway preview/autooff.html:HomeAutoOff preview/sync.html:HomeSync preview/empty.html:HomeEmpty trends.html:Trends history.html:History metrics.html:AllMetrics goal.html:Goal metric/[key].html:MetricDetail settings.html:Settings auto-setup.html:AutoSetup auto-unsupported.html:AutoUnsupported preview/weigh-searching.html:WeighSearching preview/weigh-reading.html:WeighReading preview/weigh-done.html:WeighDone preview/weigh-error.html:WeighError preview/weigh-btoff.html:BluetoothOff onboarding/index.html:OnbWelcome onboarding/profile.html:OnbProfile onboarding/health.html:OnbHealth onboarding/pair.html:OnbPair onboarding/auto.html:OnbAuto onboarding/unsupported.html:PairUnsupported"
for th in dark light; do
  sfx=""; [ $th = light ] && sfx=Light
  for pair in $PAIRS; do
    page=${pair%%:*}; name=${pair##*:}
    h=844; [ "$name" = Settings ] && h=1110
    node tools/screens/render.mjs /tmp/thulas-web-$th "$page" "$OUT/$name$sfx.png" $h > /dev/null
  done
done
echo "Rendered $(ls "$OUT" | wc -l) screens to $OUT"
