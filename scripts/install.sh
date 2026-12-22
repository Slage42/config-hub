#!/usr/bin/env bash
set -euo pipefail

REPO_URL="${CONFIG_HUB_REPO:-https://github.com/Slage42/config-hub.git}"
BRANCH="${CONFIG_HUB_BRANCH:-master}"
INSTALL_DIR="${CONFIG_HUB_DIR:-${XDG_DATA_HOME:-$HOME/.local/share}/config-hub}"

need() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "Missing required command: $1" >&2
    exit 1
  }
}

need git
need python3

if [ -d "$INSTALL_DIR/.git" ]; then
  echo "Updating existing install in $INSTALL_DIR"
  git -C "$INSTALL_DIR" fetch --tags origin
  git -C "$INSTALL_DIR" checkout "$BRANCH"
  git -C "$INSTALL_DIR" pull --ff-only origin "$BRANCH"
else
  echo "Cloning Config Hub into $INSTALL_DIR"
  mkdir -p "$(dirname "$INSTALL_DIR")"
  git clone --branch "$BRANCH" --depth 1 "$REPO_URL" "$INSTALL_DIR"
fi

"$INSTALL_DIR/scripts/install-user.sh"

if ! printf '%s' ":$PATH:" | grep -q ":$HOME/.local/bin:"; then
  echo
  echo "NOTE: ~/.local/bin is not in PATH. Add this to your shell profile:"
  echo '  export PATH="$HOME/.local/bin:$PATH"'
fi
