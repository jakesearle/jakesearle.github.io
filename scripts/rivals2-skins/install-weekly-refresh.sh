#!/usr/bin/env bash
# Installs (or reinstalls) a launchd job that runs weekly-refresh.sh every
# Friday at 10:00 local time. RoA2 content patches nearly always land on a
# Tuesday, so that gives the wiki a few days to catch up. If the Mac is asleep
# then, launchd runs it once when it wakes.
#
#   scripts/rivals2-skins/install-weekly-refresh.sh            install
#   scripts/rivals2-skins/install-weekly-refresh.sh --uninstall
#   launchctl kickstart gui/$(id -u)/local.roa2-palette-refresh   run now
#
# launchd jobs don't load your shell profile, so this records where node and
# python live right now. Re-run it after switching Node or Python versions.
set -euo pipefail

LABEL=local.roa2-palette-refresh
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
LOG="$HOME/Library/Logs/roa2-palette-refresh.log"
SCRIPT="$(cd "$(dirname "$0")" && pwd)/weekly-refresh.sh"

launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
if [ "${1:-}" = "--uninstall" ]; then
  rm -f "$PLIST"
  echo "Removed $LABEL. Its clone in ~/.local/share/roa2-palette-refresh can be deleted."
  exit 0
fi

node_bin="$(dirname "$(command -v node)")"
python="$(python3 -c 'import sys; print(sys.executable)')"
path="$node_bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"

mkdir -p "$(dirname "$PLIST")" "$(dirname "$LOG")"
cat >"$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array><string>/bin/bash</string><string>$SCRIPT</string></array>
  <key>StartCalendarInterval</key>
  <dict><key>Weekday</key><integer>5</integer><key>Hour</key><integer>10</integer><key>Minute</key><integer>0</integer></dict>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key><string>$path</string>
    <key>PYTHON</key><string>$python</string>
  </dict>
  <key>StandardOutPath</key><string>$LOG</string>
  <key>StandardErrorPath</key><string>$LOG</string>
</dict>
</plist>
EOF
plutil -lint -s "$PLIST"
launchctl bootstrap "gui/$(id -u)" "$PLIST"
echo "Installed $LABEL: Fridays at 10:00. Log: $LOG"
