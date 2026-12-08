#!/bin/bash

set -euo pipefail
cd "$(dirname "$0")"

echo "Validating source files..."

test -f manifest.json
test -f server/server.js
test -f assets/logo.png
test -f src/styles/main.scss
test -f src/styles/menu.scss

echo "Validating JavaScript..."
node --check server/server.js

echo "Validating manifest..."
python3 -m json.tool manifest.json > /dev/null

echo "Preparing build directory..."
rm -rf dist
mkdir -p dist/styles
mkdir -p dist/server

echo "Compiling SCSS..."
npx sass src/styles:dist/styles \
    --style=compressed \
    --no-source-map

echo "Copying extension files..."
cp manifest.json dist/
cp server/server.js dist/server/
cp -r assets dist/

echo "Validating production files..."
test -s dist/manifest.json
test -s dist/server/server.js
test -s dist/styles/main.css
test -s dist/styles/menu.css
test -s dist/assets/logo.png

echo "Checking production JavaScript..."
node --check dist/server/server.js

echo "Checking logo file..."
file dist/assets/logo.png

echo "Packaging extension..."
rm -f youtube-extension.zip

python3 -c "import shutil; shutil.make_archive('youtube-extension', 'zip', 'dist')"

echo "Verifying ZIP archive..."
python3 -m zipfile -t youtube-extension.zip

echo "Production files:"
find dist -type f

echo "Extension built successfully!"