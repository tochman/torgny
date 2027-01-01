#!/bin/sh
# Draws the mockups and prints them to PDF with the Chrome on this computer.
# Use: sh print.sh <an empty folder for Chrome's own files>
set -e
cd "$(dirname "$0")"
python3 build.py
chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for name in guide storyboard site; do
  "$chrome" --headless=new --disable-gpu --no-pdf-header-footer --allow-file-access-from-files \
    --user-data-dir="$1/$name" --print-to-pdf="$PWD/$name.pdf" "file://$PWD/$name.html" &
done
wait
# They name folders on this computer, and the repository is public.
rm guide.html storyboard.html site.html
