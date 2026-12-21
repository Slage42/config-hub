from __future__ import annotations

import os
import re
from pathlib import Path
from typing import Any

HOME = Path.home()


def is_system_path(target: str) -> bool:
    return re.match(r'^(?:/etc|/usr|/boot|/lib|/sbin|/var/lib|/var/cache|/run/(?!user/))', target) is not None


def _r(p: str) -> str:
    if p.startswith('~/'):
        return str(HOME / p[2:])
    return p


def _title(p: str) -> str:
    return os.path.basename(p)


PRESETS: list[dict[str, Any]] = [
    {'key': 'niri', 'groupKey': 'Window Managers', 'files': [{'path': '~/.config/niri/config.kdl', 'title': 'Niri config'}]},
    {'key': 'hyprland', 'groupKey': 'Window Managers', 'files': [
        {'path': '~/.config/hypr/hyprland.conf', 'title': 'Hyprland config'},
        {'path': '~/.config/hypr/hyprlock.conf', 'title': 'Hyprlock config'},
        {'path': '~/.config/hypr/hypridle.conf', 'title': 'Hypridle config'},
        {'path': '~/.config/hypr/hyprpaper.conf', 'title': 'Hyprpaper config'},
    ]},
    {'key': 'sway', 'groupKey': 'Window Managers', 'files': [{'path': '~/.config/sway/config', 'title': 'Sway config'}], 'dirs': [{'path': '~/.config/sway/config.d', 'pattern': r'\.conf$', 'prefix': 'Sway'}]},
    {'key': 'i3', 'groupKey': 'Window Managers', 'files': [
        {'path': '~/.config/i3/config', 'title': 'i3 config'},
        {'path': '~/.config/i3status/config', 'title': 'i3status config'},
        {'path': '~/.config/i3blocks/config', 'title': 'i3blocks config'},
    ]},
    {'key': 'awesome', 'groupKey': 'Window Managers', 'files': [{'path': '~/.config/awesome/rc.lua', 'title': 'AwesomeWM config'}]},
    {'key': 'bspwm', 'groupKey': 'Window Managers', 'files': [
        {'path': '~/.config/bspwm/bspwmrc', 'title': 'bspwm config'},
        {'path': '~/.config/sxhkd/sxhkdrc', 'title': 'sxhkd keybindings'},
    ]},
    {'key': 'openbox', 'groupKey': 'Window Managers', 'files': [
        {'path': '~/.config/openbox/rc.xml', 'title': 'Openbox config'},
        {'path': '~/.config/openbox/menu.xml', 'title': 'Openbox menu'},
        {'path': '~/.config/tint2/tint2rc', 'title': 'tint2 panel'},
    ]},
    {'key': 'kitty', 'groupKey': 'Terminals', 'files': [
        {'path': '~/.config/kitty/kitty.conf', 'title': 'Kitty config'},
        {'path': '~/.config/kitty/theme.conf', 'title': 'Kitty theme'},
    ], 'dirs': [{'path': '~/.config/kitty/conf.d', 'pattern': r'\.conf$', 'prefix': 'Kitty'}]},
    {'key': 'alacritty', 'groupKey': 'Terminals', 'files': [
        {'path': '~/.config/alacritty/alacritty.toml', 'title': 'Alacritty config (TOML)'},
        {'path': '~/.config/alacritty/alacritty.yml', 'title': 'Alacritty config (YAML)'},
    ]},
    {'key': 'wezterm', 'groupKey': 'Terminals', 'files': [
        {'path': '~/.config/wezterm/wezterm.lua', 'title': 'WezTerm config (Lua)'},
        {'path': '~/.config/wezterm/wezterm.toml', 'title': 'WezTerm config (TOML)'},
    ]},
    {'key': 'foot', 'groupKey': 'Terminals', 'files': [{'path': '~/.config/foot/foot.ini', 'title': 'Foot config'}]},
    {'key': 'xterm', 'groupKey': 'Terminals', 'files': [
        {'path': '~/.Xresources', 'title': 'X resources (xterm/urxvt)'},
        {'path': '~/.Xdefaults', 'title': 'X defaults'},
    ]},
    {'key': 'bash', 'groupKey': 'Shells', 'files': [
        {'path': '~/.bashrc', 'title': 'Bash rc'},
        {'path': '~/.bash_profile', 'title': 'Bash profile'},
        {'path': '~/.bash_aliases', 'title': 'Bash aliases'},
        {'path': '~/.profile', 'title': 'Login profile'},
        {'path': '/etc/bash.bashrc', 'title': 'System Bash rc'},
    ]},
    {'key': 'zsh', 'groupKey': 'Shells', 'files': [
        {'path': '~/.zshrc', 'title': 'Zsh rc'},
        {'path': '~/.zshenv', 'title': 'Zsh env'},
        {'path': '~/.zprofile', 'title': 'Zsh profile'},
        {'path': '/etc/zsh/zshenv', 'title': 'System Zsh env'},
    ]},
    {'key': 'fish', 'groupKey': 'Shells', 'files': [{'path': '~/.config/fish/config.fish', 'title': 'Fish config'}], 'dirs': [{'path': '~/.config/fish/conf.d', 'pattern': r'\.fish$', 'prefix': 'Fish'}]},
    {'key': 'neovim', 'groupKey': 'Editors', 'files': [
        {'path': '~/.config/nvim/init.lua', 'title': 'Neovim init (Lua)'},
        {'path': '~/.config/nvim/init.vim', 'title': 'Neovim init (VimL)'},
    ], 'dirs': [{'path': '~/.config/nvim/lua', 'pattern': r'\.lua$', 'prefix': 'Neovim Lua', 'limit': 12}]},
    {'key': 'vim', 'groupKey': 'Editors', 'files': [
        {'path': '~/.vimrc', 'title': 'Vim rc'},
        {'path': '/etc/vim/vimrc', 'title': 'System Vim rc'},
    ]},
    {'key': 'helix', 'groupKey': 'Editors', 'files': [
        {'path': '~/.config/helix/config.toml', 'title': 'Helix config'},
        {'path': '~/.config/helix/languages.toml', 'title': 'Helix languages'},
    ]},
    {'key': 'nano', 'groupKey': 'Editors', 'files': [{'path': '~/.nanorc', 'title': 'Nano rc'}, {'path': '/etc/nanorc', 'title': 'System nanorc'}]},
    {'key': 'gtk', 'groupKey': 'Desktop', 'files': [
        {'path': '~/.config/gtk-3.0/settings.ini', 'title': 'GTK 3 settings'},
        {'path': '~/.config/gtk-4.0/settings.ini', 'title': 'GTK 4 settings'},
        {'path': '~/.gtkrc-2.0', 'title': 'GTK 2 settings'},
        {'path': '/etc/gtk-3.0/settings.ini', 'title': 'System GTK 3 settings'},
    ]},
    {'key': 'qt', 'groupKey': 'Desktop', 'files': [
        {'path': '~/.config/qt5ct/qt5ct.conf', 'title': 'Qt5ct config'},
        {'path': '~/.config/qt6ct/qt6ct.conf', 'title': 'Qt6ct config'},
    ]},
    {'key': 'kde', 'groupKey': 'Desktop', 'files': [
        {'path': '~/.config/kdeglobals', 'title': 'KDE globals'},
        {'path': '~/.config/kwinrc', 'title': 'KWin config'},
    ]},
    {'key': 'grub', 'groupKey': 'System', 'files': [{'path': '/etc/default/grub', 'title': 'GRUB default'}], 'dirs': [{'path': '/etc/default/grub.d', 'pattern': r'\.cfg$', 'prefix': 'GRUB'}]},
    {'key': 'fstab', 'groupKey': 'System', 'files': [
        {'path': '/etc/fstab', 'title': 'Filesystem table'},
        {'path': '/etc/crypttab', 'title': 'Encrypted volumes'},
    ]},
    {'key': 'environment', 'groupKey': 'System', 'files': [
        {'path': '/etc/environment', 'title': 'System environment'},
        {'path': '/etc/profile', 'title': 'System profile'},
        {'path': '/etc/locale.conf', 'title': 'Locale config'},
        {'path': '/etc/vconsole.conf', 'title': 'Console config'},
        {'path': '/etc/hostname', 'title': 'Hostname'},
    ]},
    {'key': 'sysctl', 'groupKey': 'System', 'files': [{'path': '/etc/sysctl.conf', 'title': 'Kernel parameters'}], 'dirs': [{'path': '/etc/sysctl.d', 'pattern': r'\.conf$', 'prefix': 'sysctl', 'limit': 12}]},
    {'key': 'systemd', 'groupKey': 'System', 'files': [
        {'path': '/etc/systemd/system.conf', 'title': 'systemd system.conf'},
        {'path': '/etc/systemd/journald.conf', 'title': 'systemd journald.conf'},
        {'path': '/etc/systemd/resolved.conf', 'title': 'systemd resolved.conf'},
        {'path': '/etc/systemd/logind.conf', 'title': 'systemd logind.conf'},
    ]},
    {'key': 'modprobe', 'groupKey': 'System', 'dirs': [{'path': '/etc/modprobe.d', 'pattern': r'\.conf$', 'prefix': 'modprobe', 'limit': 12}]},
    {'key': 'udev', 'groupKey': 'System', 'dirs': [{'path': '/etc/udev/rules.d', 'pattern': r'\.rules$', 'prefix': 'udev', 'limit': 12}]},
    {'key': 'sudo', 'groupKey': 'Security', 'files': [{'path': '/etc/sudoers', 'title': 'sudoers'}], 'dirs': [{'path': '/etc/sudoers.d', 'prefix': 'sudoers', 'limit': 8}]},
    {'key': 'security', 'groupKey': 'Security', 'files': [
        {'path': '/etc/security/limits.conf', 'title': 'Resource limits'},
        {'path': '/etc/login.defs', 'title': 'Login defaults'},
    ]},
    {'key': 'ssh', 'groupKey': 'Security', 'files': [
        {'path': '/etc/ssh/sshd_config', 'title': 'SSH daemon config'},
        {'path': '~/.ssh/config', 'title': 'SSH client config (user)'},
    ], 'dirs': [{'path': '/etc/ssh/sshd_config.d', 'pattern': r'\.conf$', 'prefix': 'sshd', 'limit': 8}]},
    {'key': 'display-manager', 'groupKey': 'System', 'files': [
        {'path': '/etc/gdm3/custom.conf', 'title': 'GDM config'},
        {'path': '/etc/gdm/custom.conf', 'title': 'GDM config'},
        {'path': '/etc/sddm.conf', 'title': 'SDDM config'},
        {'path': '/etc/lightdm/lightdm.conf', 'title': 'LightDM config'},
    ], 'dirs': [
        {'path': '/etc/sddm.conf.d', 'pattern': r'\.conf$', 'prefix': 'SDDM', 'limit': 8},
    ]},
    {'key': 'xorg', 'groupKey': 'System', 'files': [{'path': '/etc/X11/xorg.conf', 'title': 'Xorg config'}], 'dirs': [{'path': '/etc/X11/xorg.conf.d', 'pattern': r'\.conf$', 'prefix': 'Xorg', 'limit': 12}]},
    {'key': 'hosts', 'groupKey': 'Network', 'files': [
        {'path': '/etc/hosts', 'title': 'Hosts'},
        {'path': '/etc/resolv.conf', 'title': 'DNS resolvers'},
        {'path': '/etc/nsswitch.conf', 'title': 'Name service switch'},
    ]},
    {'key': 'networkmanager', 'groupKey': 'Network', 'files': [{'path': '/etc/NetworkManager/NetworkManager.conf', 'title': 'NetworkManager config'}], 'dirs': [{'path': '/etc/NetworkManager/conf.d', 'pattern': r'\.conf$', 'prefix': 'NetworkManager', 'limit': 8}]},
    {'key': 'pacman', 'groupKey': 'Package Managers', 'files': [
        {'path': '/etc/pacman.conf', 'title': 'pacman config (Arch)'},
        {'path': '/etc/pacman.d/mirrorlist', 'title': 'Arch mirrorlist'},
    ]},
    {'key': 'apt', 'groupKey': 'Package Managers', 'files': [{'path': '/etc/apt/sources.list', 'title': 'APT sources (Debian/Ubuntu)'}], 'dirs': [{'path': '/etc/apt/sources.list.d', 'pattern': r'\.(list|sources)$', 'prefix': 'APT source', 'limit': 10}]},
    {'key': 'dnf', 'groupKey': 'Package Managers', 'files': [{'path': '/etc/dnf/dnf.conf', 'title': 'DNF config (Fedora/RHEL)'}], 'dirs': [{'path': '/etc/yum.repos.d', 'pattern': r'\.repo$', 'prefix': 'yum repo', 'limit': 10}]},
    {'key': 'pipewire', 'groupKey': 'Audio', 'files': [
        {'path': '~/.config/pipewire/pipewire.conf', 'title': 'PipeWire config (user)'},
        {'path': '/etc/pipewire/pipewire.conf', 'title': 'PipeWire config (system)'},
    ]},
    {'key': 'pulseaudio', 'groupKey': 'Audio', 'files': [
        {'path': '~/.config/pulse/client.conf', 'title': 'PulseAudio client (user)'},
        {'path': '/etc/pulse/client.conf', 'title': 'PulseAudio client (system)'},
    ]},
    {'key': 'fontconfig', 'groupKey': 'Fonts', 'files': [
        {'path': '~/.config/fontconfig/fonts.conf', 'title': 'Fontconfig (user)'},
        {'path': '/etc/fonts/fonts.conf', 'title': 'Fontconfig (system)'},
    ], 'dirs': [{'path': '/etc/fonts/conf.d', 'pattern': r'\.conf$', 'prefix': 'fontconfig', 'limit': 10}]},
    {'key': 'git', 'groupKey': 'Development', 'files': [
        {'path': '~/.gitconfig', 'title': 'Git config (user)'},
        {'path': '~/.config/git/config', 'title': 'Git config (XDG)'},
        {'path': '/etc/gitconfig', 'title': 'Git config (system)'},
    ]},
    {'key': 'npm', 'groupKey': 'Development', 'files': [
        {'path': '~/.npmrc', 'title': 'npm config'},
        {'path': '~/.yarnrc.yml', 'title': 'Yarn config'},
    ]},
    {'key': 'docker', 'groupKey': 'Development', 'files': [
        {'path': '/etc/docker/daemon.json', 'title': 'Docker daemon config'},
        {'path': '~/.docker/config.json', 'title': 'Docker user config'},
    ]},
]


def scan_presets() -> list[dict[str, Any]]:
    seen: set[str] = set()
    found: list[dict[str, Any]] = []

    def add(preset: dict[str, Any], resolved: str, title: str) -> None:
        if resolved in seen or not os.path.exists(resolved):
            return
        seen.add(resolved)
        found.append({
            'presetKey': preset['key'],
            'path': resolved,
            'title': title,
            'groupKey': preset.get('groupKey'),
            'requiresRoot': is_system_path(resolved),
        })

    for preset in PRESETS:
        for entry in preset.get('files', []):
            file_path = entry['path'] if isinstance(entry, dict) else entry
            title = entry.get('title') if isinstance(entry, dict) else None
            add(preset, _r(file_path), title or _title(file_path))
        for d in preset.get('dirs', []):
            resolved_dir = _r(d['path'])
            try:
                names = sorted(os.listdir(resolved_dir))
            except Exception:
                continue
            pattern = re.compile(d['pattern']) if d.get('pattern') else None
            count = 0
            limit = int(d.get('limit', 8))
            for name in names:
                full = os.path.join(resolved_dir, name)
                if not os.path.isfile(full):
                    continue
                if pattern and not pattern.search(name):
                    continue
                title = f"{d['prefix']}: {name}" if d.get('prefix') else name
                add(preset, full, title)
                count += 1
                if count >= limit:
                    break
    return found
