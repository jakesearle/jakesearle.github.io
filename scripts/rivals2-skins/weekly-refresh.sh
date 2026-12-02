#!/usr/bin/env bash
# Weekly re-scrape of dragdown.wiki for the Rivals 2 Alt Palette Tracker.
#
# Runs on this Mac (installed by install-weekly-refresh.sh) because the wiki's
# Cloudflare front blocks GitHub's servers. It works in its own clone of the
# repo, so your checkout, branch and uncommitted work are never touched:
#
#   1. reset the clone to origin/main
#   2. scrape (the scraper refuses to write if skins went missing)
#   3. stop here if nothing changed
#   4. run the tests against the new data
#   5. commit and push to main, which deploys the site
#
# Any failure posts a macOS notification; details are in the log:
#   ~/Library/Logs/roa2-palette-refresh.log
set -euo pipefail

REPO_URL="${REPO_URL:-git@github.com:jakesearle/jakesearle.github.io.git}"
WORKDIR="${WORKDIR:-$HOME/.local/share/roa2-palette-refresh}"
PYTHON="${PYTHON:-python3}"
DATA=rivals/palettes/palettes.json
SCRIPTS=scripts/rivals2-skins

notify() {
  osascript -e "display notification \"$1\" with title \"Rivals 2 palette refresh\"" 2>/dev/null || true
}
trap 'notify "Failed. See ~/Library/Logs/roa2-palette-refresh.log"' ERR

echo "── $(date '+%Y-%m-%d %H:%M:%S')"

if [ ! -d "$WORKDIR/repo/.git" ]; then
  mkdir -p "$WORKDIR"
  git clone --quiet "$REPO_URL" "$WORKDIR/repo"
fi
cd "$WORKDIR/repo"
# This clone exists only for this job, so a hard reset loses nothing.
git fetch --quiet origin main
git checkout --quiet -B main origin/main
git reset --quiet --hard origin/main

if [ ! -x .venv/bin/python ]; then
  "$PYTHON" -m venv .venv
fi
.venv/bin/pip install --quiet --disable-pip-version-check -r "$SCRIPTS/requirements.txt"

summary="$(mktemp)"
.venv/bin/python "$SCRIPTS/scrape_palettes.py" --refresh --summary "$summary"

if git diff --quiet -- "$DATA"; then
  echo "No skin or palette changes."
  exit 0
fi

# npm ci also points git at the repo's hooks, so the push gets the usual
# personal-information scan.
npm ci --silent --no-audit --no-fund
npm run --silent test:run

git add "$DATA"
{
  echo "Refresh Rivals 2 palette data from dragdown.wiki"
  echo
  cat "$summary"
} | git commit --quiet -F -
git push --quiet origin main
cat "$summary"
notify "Pushed new palette data; the site is deploying."
