#!/bin/sh
# Prints guide.html to public/guide/skriva-for-torgny.pdf with the Chrome on this computer.
# Use: sh docs/guide/build.sh
set -e
cd "$(dirname "$0")"
chrome="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
profile="$(mktemp -d)"
trap 'rm -r "$profile"' EXIT
mkdir -p ../../public/guide
"$chrome" --headless=new --disable-gpu --disable-background-networking --disable-extensions --no-first-run \
  --no-pdf-header-footer --allow-file-access-from-files \
  --export-tagged-pdf --generate-pdf-document-outline --user-data-dir="$profile" \
  --print-to-pdf="$PWD/../../public/guide/skriva-for-torgny.pdf" "file://$PWD/guide.html"
