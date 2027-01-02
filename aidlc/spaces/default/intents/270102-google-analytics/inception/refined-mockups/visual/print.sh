#!/bin/sh
# Draws the mockups and prints them to screens.pdf with the Chrome on this computer.
# Use, after "npm run build": sh print.sh <an empty folder for Chrome's own files>
set -e
cd "$(dirname "$0")"
python3 build.py
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --no-pdf-header-footer \
  --allow-file-access-from-files --user-data-dir="$1" --print-to-pdf="$PWD/screens.pdf" "file://$PWD/screens.html"
# It names folders on this computer, and the repository is public.
rm screens.html
