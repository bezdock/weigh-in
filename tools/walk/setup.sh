#!/bin/sh
# Puts the emulator in one test setup: screen size and density, font size, theme and navigation style.
# Usage: setup.sh <WxH> <density> <font-scale> <dark|light> <gestural|threebutton>
set -x
adb shell wm size "$1"
adb shell wm density "$2"
adb shell settings put system font_scale "$3"
if [ "$4" = dark ]; then adb shell cmd uimode night yes; else adb shell cmd uimode night no; fi
adb shell cmd overlay enable-exclusive --category "com.android.internal.systemui.navbar.$5" || true
sleep 3
adb shell wm size
adb shell wm density
