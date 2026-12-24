#!/bin/sh
# Local build with GitHub's own gem versions. No network. Strips the Umami tag from the output only.
set -e
cd "$(dirname "$0")/.."
docker run --rm --network none -v "$PWD:/site" -w /site -e BUNDLE_PATH=/site/vendor/bundle \
  -e BUNDLE_APP_CONFIG=/tmp/b -e PAGES_REPO_NWO=groovecoder/groovecoder.com -e JEKYLL_ENV=production ruby:3.3 \
  bundle exec jekyll build --config _config.yml,tool-bakeoff/local.yml
grep -rl 'cloud.umami.is' _site --include='*.html' | xargs sed -i '' '/cloud\.umami\.is/d'
# Copy only the browser files the diagrams load.
L=_site/tool-bakeoff/lib; N=tool-bakeoff/node_modules
mkdir -p $L/mermaid
cp -R $N/mermaid/dist $L/mermaid/; cp $N/roughjs/bundled/rough.esm.js $L/
