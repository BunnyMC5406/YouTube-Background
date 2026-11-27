#!/bin/bash

set -e
cd "$(dirname "$0")"

echo "Validating JavaScript..."
node --check server/server.js

echo "Validating manifest..."
python3 -m json.tool manifest.json > /dev/null

echo "Preparing build directory..."
rm -rf dist
mkdir -p dist/styles
mkdir -p dist/server

echo "Compiling SCSS..."
npx sass src/styles:dist/styles --no-source-map

echo "Copying extension files..."
cp manifest.json dist/
cp server/server.js dist/server/
cp -r assets dist/

echo "Checking compiled CSS..."
test -f dist/styles/main.css
test -f dist/styles/menu.css

echo "Packaging extension..."
python3 -c "import shutil; shutil.make_archive('youtube-extension', 'zip', 'dist')"

echo "Extension built successfully!"