#!/usr/bin/env bash
set -euo pipefail

BIN_DIR="${XDG_BIN_HOME:-$HOME/.local/bin}"
DATA_DIR="${XDG_DATA_HOME:-$HOME/.local/share}"
APP_DIR="$DATA_DIR/applications"
ICON_DIR="$DATA_DIR/icons/hicolor/scalable/apps"

rm -f "$BIN_DIR/config-hub" "$BIN_DIR/config-hub-cli" "$BIN_DIR/config-hub-tui"
rm -f "$APP_DIR/config-hub.desktop" "$APP_DIR/config-hub-tui.desktop"
rm -f "$ICON_DIR/config-hub.svg"

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "$APP_DIR" >/dev/null 2>&1 || true
fi

echo "Removed Config Hub user launchers/desktop entries."
echo "Data and database were not removed: ${XDG_CONFIG_HOME:-$HOME/.config}/config-hub"
