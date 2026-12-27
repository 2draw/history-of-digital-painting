#!/bin/bash
# Puts this repo's main branch on https://history-of-digital.2draw.net. Only the owner's Cloudflare login can.
#   bash scripts/publish.sh ["commit message"]     commits what has changed first; stops at the first thing that is wrong
set -euo pipefail
cd "$(dirname "$0")/.."; MSG=${1:-Update the site}
WRANGLER=${WRANGLER:-$HOME/github/2draw.net/worker/node_modules/.bin/wrangler}
[ "$(git branch --show-current)" = main ] || { echo "Not on main. Merge first."; exit 1; }
git fetch -q; [ -z "$(git log HEAD..origin/main --oneline)" ] || { echo "GitHub has newer changes. Run git pull first."; exit 1; }
node scripts/fonts.mjs; node scripts/thumbs.mjs; node scripts/pictures.mjs list
# Tests share this computer with 2draw.net's: they wait for their turn where its queue is there.
node scripts/turn.mjs node test/run.mjs --all
node scripts/pictures.mjs push
git add -A; git diff --cached --quiet || git commit -qm "$MSG"; git push -q
# Built again, because a page's "Updated" day comes from its commit.
node site/build.mjs; [ -z "${DRY:-}" ] || exit 0
"$WRANGLER" deploy --config wrangler.jsonc
sleep 45; node scripts/check-live.mjs
