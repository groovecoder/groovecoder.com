#!/bin/sh
# Local build with GitHub's own gem versions. No network. Strips the Umami tag from the output only.
# Usage: sh scripts/preview.sh [--drafts]   (--drafts also builds the posts in _drafts/)
set -e
case "$*" in
  ""|--drafts) ;;
  *) echo "Usage: sh scripts/preview.sh [--drafts]" >&2; exit 2 ;;
esac
cd "$(dirname "$0")/.."
docker run --rm --network none -v "$PWD:/site" -w /site -e BUNDLE_PATH=/site/vendor/bundle \
  -e BUNDLE_APP_CONFIG=/tmp/b -e PAGES_REPO_NWO=groovecoder/groovecoder.com -e JEKYLL_ENV=production ruby:3.3 \
  bundle exec jekyll build --config _config.yml,scripts/preview.yml "$@"
grep -rl 'cloud.umami.is' _site --include='*.html' | xargs sed -i '' '/cloud\.umami\.is/d'
