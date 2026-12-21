#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
BIN_DIR="${XDG_BIN_HOME:-$HOME/.local/bin}"
DATA_DIR="${XDG_DATA_HOME:-$HOME/.local/share}"
APP_DIR="$DATA_DIR/applications"
ICON_DIR="$DATA_DIR/icons/hicolor/scalable/apps"

mkdir -p "$BIN_DIR" "$APP_DIR" "$ICON_DIR"

make_launcher() {
  local name="$1"
  local cmd="$2"
  cat > "$BIN_DIR/$name" <<EOF
#!/usr/bin/env bash
set -euo pipefail
exec python3 "$ROOT/native/cli.py" $cmd "\$@"
EOF
  chmod +x "$BIN_DIR/$name"
}

make_launcher config-hub gui
make_launcher config-hub-cli ""
make_launcher config-hub-tui tui

install -Dm644 "$ROOT/assets/config-hub.svg" "$ICON_DIR/config-hub.svg"
install -Dm644 "$ROOT/assets/config-hub.desktop" "$APP_DIR/config-hub.desktop"
install -Dm644 "$ROOT/assets/config-hub-tui.desktop" "$APP_DIR/config-hub-tui.desktop"

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "$APP_DIR" >/dev/null 2>&1 || true
fi
if command -v gtk-update-icon-cache >/dev/null 2>&1; then
  gtk-update-icon-cache -q -f -t "$DATA_DIR/icons/hicolor" >/dev/null 2>&1 || true
fi

echo "Config Hub installed for user:"
echo "  launchers: $BIN_DIR/config-hub, config-hub-cli, config-hub-tui"
echo "  desktop:   $APP_DIR/config-hub.desktop"
echo "  TUI entry: $APP_DIR/config-hub-tui.desktop"
echo "  icon:      $ICON_DIR/config-hub.svg"
