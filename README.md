# Config Hub

Config Hub is a Linux desktop app for discovering and managing configuration files: window managers, terminals, shells, editors, system configs, network settings, and more.

It ships in three forms:

- **GUI (native, no Electron)** — GTK3 + WebKitGTK window with a React UI.
- **TUI** — terminal interface built with Textual; can follow the Ryoku palette.
- **CLI** — scriptable commands over the same local database.

All forms use the same SQLite database at `~/.config/config-hub/app.db`. Files on disk are the source of truth.

## Requirements

- Python 3
- `python-gobject`
- GTK3 + WebKitGTK 4.1
- `python-textual`

Arch Linux:

```bash
sudo pacman -S --needed git python python-gobject gtk3 webkit2gtk-4.1 python-textual hicolor-icon-theme
```

## Install

### Quick install (recommended)

Installs Config Hub to `~/.local/share/config-hub` and adds launchers/desktop entries for the current user:

```bash
curl -fsSL https://raw.githubusercontent.com/Slage42/config-hub/master/scripts/install.sh | bash
```

After install:

```bash
config-hub      # GUI
config-hub-tui  # TUI
config-hub-cli  # CLI
```

If `~/.local/bin` is not in your `PATH`, add this to your shell profile:

```bash
export PATH="$HOME/.local/bin:$PATH"
```

### Manual install from source

```bash
git clone https://github.com/Slage42/config-hub.git
cd config-hub
./scripts/install-user.sh
```

This creates user launchers in `~/.local/bin` and desktop entries in `~/.local/share/applications`.

### Update

If you used the quick installer:

```bash
bash ~/.local/share/config-hub/scripts/update-user.sh
```

Or run the quick install command again — it updates an existing install.

If you installed from a manual clone:

```bash
cd config-hub
git pull --ff-only
./scripts/install-user.sh
```

### Uninstall (user install)

```bash
bash ~/.local/share/config-hub/scripts/uninstall-user.sh
```

Or from a clone:

```bash
./scripts/uninstall-user.sh
```

This removes launchers, desktop entries, and the icon. Your config database is kept at `~/.config/config-hub/`.

### Arch Linux local package

The AUR package is not published yet (AUR registration was temporarily closed), but you can build/install it locally:

```bash
git clone https://github.com/Slage42/config-hub.git
cd config-hub/packaging/aur
makepkg -si
```

## Run without installing

```bash
git clone https://github.com/Slage42/config-hub.git
cd config-hub
./config-hub        # native GUI
./config-hub-tui    # terminal UI
./config-hub-cli --help
```

## CLI examples

```bash
./config-hub-cli scan
./config-hub-cli groups
./config-hub-cli configs
./config-hub-cli read <config-id>
./config-hub-cli save <config-id> --file ./file.conf
./config-hub-cli set windowOpacity 0.85
./config-hub-cli ryoku-theme
```

## TUI keys

- `Ctrl+S` — save
- `Ctrl+R` — reload
- `F5` — scan presets
- `Ctrl+T` — toggle Ryoku theme / textual-dark
- `q` — quit

The TUI reads `~/.cache/ryoku/colors.json` when available (read-only). It never writes Ryoku-owned files.

## Development

The bundled renderer is already in `out/renderer/`. Rebuild it only if you change the frontend:

```bash
npm install
npm run build
```

Static checks:

```bash
npx tsc -b
python3 -m py_compile native/*.py
```

## Safety notes

- Config files are edited in place; backups are created before saving.
- Writes resolve symlinks (realpath) and use atomic replace for user-owned files.
- System paths are written through `pkexec` with `sudo -n`/`sudo -S` fallback, without a shell.
- The app should not be run as root.

## License

MIT — see [`LICENSE`](./LICENSE).
