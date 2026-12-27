#!/bin/bash
# Puts this repo's main branch on https://history-of-digital.2draw.net. Only the owner's Cloudflare login can.
#   bash scripts/publish.sh ["commit message"]     commits what has changed first; stops at the first thing that is wrong
set -euo pipefail
cd "$(dirname "$0")/.."; MSG=${1:-Update the site}
WRANGLER=${WRANGLER:-$HOME/github/2draw.net/worker/node_modules/.bin/wrangler}
[ "$(git branch --show-current)" = main ] || { echo "Not on main. Merge first."; exit 1; }
git fetch -q; [ -z "$(git log HEAD..origin/main --oneline)" ] || { echo "GitHub has newer changes. Run git pull first."; exit 1; }
node scripts/fonts.mjs; node scripts/thumbs.mjs; node scripts/pictures.mjs list
node scripts/pictures.mjs push
git add -A; git diff --cached --quiet || git commit -qm "$MSG"
# Built after the commit, because a page's "Updated" day comes from it.
node site/build.mjs
# GitHub runs the tests, on the branch "next". It gets the private pictures from the live site, so when one of them is new they run here instead.
SHA=$(git rev-parse HEAD); REPO=2draw/history-of-digital-painting
if [ -n "${LOCAL:-}" ] || ! node scripts/pictures.mjs same; then
  # Tests share this computer with 2draw.net's: they wait for their turn where its queue is there.
  node scripts/turn.mjs node test/run.mjs --all --no-build
else
  run() { gh run list -R $REPO --workflow Tests --commit "$SHA" -L 1 --json "$1" -q ".[0].$1 // empty"; }
  git push -qf origin HEAD:next
  for _ in $(seq 24); do ID=$(run databaseId); [ -n "$ID" ] && break; sleep 5; done
  [ -n "$ID" ] || { echo "GitHub did not start the tests. LOCAL=1 runs them here."; exit 1; }
  echo "Tests: https://github.com/$REPO/actions/runs/$ID"
  case "$(run conclusion)" in failure|cancelled|timed_out) gh run rerun "$ID" -R $REPO --failed; sleep 10;; esac
  gh run watch "$ID" -R $REPO --exit-status --interval 15 >/dev/null || {
    gh run view "$ID" -R $REPO --log-failed | grep -oE '(FAIL|NOT BUILT|Some pictures|[0-9]+ FAILED).*' | head -40; echo "Not published."; exit 1; }
fi
git push -q; [ -z "${DRY:-}" ] || exit 0
"$WRANGLER" deploy --config wrangler.jsonc
sleep 45; node scripts/check-live.mjs
