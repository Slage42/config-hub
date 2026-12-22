#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
if [ -d "$ROOT/.git" ]; then
  echo "Updating repository in $ROOT"
  git -C "$ROOT" pull --ff-only
fi
"$ROOT/scripts/install-user.sh"
