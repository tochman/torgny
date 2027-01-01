#!/bin/sh
# Photographs the tool again for the guidebook and the films: sh docs/guide/capture.sh
# Needs Node 22 and cwebp. Nothing outside this computer is called.
set -e
cd "$(dirname "$0")/../.."
VITE_SUPABASE_URL=http://localhost:54321 VITE_SUPABASE_ANON_KEY=ci-placeholder-anon-key npm run build
# Cypress' own browser in Swedish, so that it says "Välj fil", and with two pixels for each so that pictures are sharp.
ELECTRON_EXTRA_LAUNCH_ARGS='--lang=sv --force-device-scale-factor=2' \
  npx start-server-and-test preview http://localhost:4173 \
  'cypress run --browser electron --config-file docs/guide/capture.config.ts'
for picture in cypress/screenshots/guide/capture.cy.ts/*.png; do
  cwebp -quiet -q 88 "$picture" -o "docs/guide/shots/$(basename "$picture" .png).webp"
done
