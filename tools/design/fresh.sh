#!/bin/bash
# Fails when design/generated/ or design/manifest.json is out of date with the rest of design/.
# DesignHub's own check doesn't compare token values with the generated files, so this rebuilds a copy and diffs.
set -e
cd "$(dirname "$0")/../.."
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
cp -r design "$tmp/"
npx designhub build "$tmp" > /dev/null
if ! diff -rq "$tmp/design/generated" design/generated > /dev/null || ! diff -q "$tmp/design/manifest.json" design/manifest.json > /dev/null; then
  diff -rq "$tmp/design/generated" design/generated || true
  echo 'design/generated is out of date with design/: run npm run design, then commit the result'
  exit 1
fi
echo 'design/generated matches design/'
