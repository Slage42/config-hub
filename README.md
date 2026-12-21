# Config Hub

Config Hub is a Linux desktop app for discovering and managing configuration files: window managers, terminals, shells, editors, system configs, network settings and more. It ships in three forms:

- **GUI (native, no Electron)** — GTK3 + WebKitGTK window with a React UI.
- **TUI** — terminal interface built with Textual; can follow the Ryoku palette.
- **CLI** — scriptable commands over the same local database.

All forms use the same SQLite database at `~/.config/config-hub/app.db`. Files on disk are the source of truth.

## Requirements

- Python 3 with `python-gobject`, `python-textual`
- GTK3, WebKitGTK 4.1 (`webkit2gtk-4.1`)
- Node.js/npm only when rebuilding the bundled renderer

Arch packages: `gtk3 webkit2gtk-4.1 python-gobject python-textual hicolor-icon-theme`.

## Build renderer

```bash
npm install
npm run build
```

## Run from source

```bash
./config-hub        # native GUI
./config-hub-tui    # terminal UI
./config-hub-cli    # CLI help
```

CLI examples:

```bash
./config-hub-cli scan
./config-hub-cli groups
./config-hub-cli configs
./config-hub-cli read <config-id>
./config-hub-cli save <config-id> --file ./file.conf
./config-hub-cli set windowOpacity 0.85
./config-hub-cli ryoku-theme
```

## Install into applications menu (user-level)

```bash
./scripts/install-user.sh
```

This installs `config-hub`, `config-hub-cli`, `config-hub-tui` into `~/.local/bin`, desktop entries into `~/.local/share/applications`, and the icon into `~/.local/share/icons/hicolor/scalable/apps`.

## TUI keys

- `Ctrl+S` — save
- `Ctrl+R` — reload
- `F5` — scan presets
- `Ctrl+T` — toggle Ryoku theme / textual-dark
- `q` — quit

The TUI reads `~/.cache/ryoku/colors.json` when available (read-only). It never writes Ryoku-owned files.

## Safety notes

- Config files are edited in place; backups are created before saving.
- Writes resolve symlinks (realpath) and use atomic replace for user-owned files.
- System paths are written through `pkexec` with `sudo -n`/`sudo -S` fallback, without a shell.
- The app should not be run as root.

## License

MIT — see `LICENSE`.
