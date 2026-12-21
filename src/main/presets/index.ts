import { existsSync, readdirSync } from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import type { PresetCandidate } from '../../shared/types'
import { isSystemPath } from '../services/privilege'

type PresetFile = string | { path: string; title?: string }

interface PresetDir {
  path: string
  /** Regular expression applied to file names, e.g. '\\.conf$'. */
  pattern?: string
  /** Maximum number of files taken from the directory (sorted by name). */
  limit?: number
  /** Optional prefix for titles, e.g. 'sysctl'. */
  prefix?: string
}

interface Preset {
  key: string
  groupKey: string | null
  files?: PresetFile[]
  dirs?: PresetDir[]
}

/**
 * Presets cover window managers, terminals, shells, editors, desktop
 * environments, system services, package managers and distro-specific files.
 * Each preset group is also used as the title of a group created by "Scan".
 * Only files that actually exist are returned by scanPresets().
 */
const PRESETS: Preset[] = [
  // ── Window managers / compositors ────────────────────────────────────────
  {
    key: 'niri', groupKey: 'Window Managers',
    files: [{ path: '~/.config/niri/config.kdl', title: 'Niri config' }],
  },
  {
    key: 'hyprland', groupKey: 'Window Managers',
    files: [
      { path: '~/.config/hypr/hyprland.conf', title: 'Hyprland config' },
      { path: '~/.config/hypr/hyprlock.conf', title: 'Hyprlock config' },
      { path: '~/.config/hypr/hypridle.conf', title: 'Hypridle config' },
      { path: '~/.config/hypr/hyprpaper.conf', title: 'Hyprpaper config' },
    ],
  },
  {
    key: 'sway', groupKey: 'Window Managers',
    files: [{ path: '~/.config/sway/config', title: 'Sway config' }],
    dirs: [{ path: '~/.config/sway/config.d', pattern: '\\.conf$', prefix: 'Sway' }],
  },
  {
    key: 'i3', groupKey: 'Window Managers',
    files: [
      { path: '~/.config/i3/config', title: 'i3 config' },
      { path: '~/.config/i3status/config', title: 'i3status config' },
      { path: '~/.config/i3blocks/config', title: 'i3blocks config' },
    ],
  },
  {
    key: 'awesome', groupKey: 'Window Managers',
    files: [{ path: '~/.config/awesome/rc.lua', title: 'AwesomeWM config' }],
  },
  {
    key: 'bspwm', groupKey: 'Window Managers',
    files: [
      { path: '~/.config/bspwm/bspwmrc', title: 'bspwm config' },
      { path: '~/.config/sxhkd/sxhkdrc', title: 'sxhkd keybindings' },
    ],
  },
  {
    key: 'openbox', groupKey: 'Window Managers',
    files: [
      { path: '~/.config/openbox/rc.xml', title: 'Openbox config' },
      { path: '~/.config/openbox/menu.xml', title: 'Openbox menu' },
      { path: '~/.config/tint2/tint2rc', title: 'tint2 panel' },
    ],
  },
  {
    key: 'fluxbox', groupKey: 'Window Managers',
    files: [
      { path: '~/.fluxbox/init', title: 'Fluxbox init' },
      { path: '~/.fluxbox/keys', title: 'Fluxbox keys' },
      { path: '~/.fluxbox/apps', title: 'Fluxbox apps' },
      { path: '~/.fluxbox/startup', title: 'Fluxbox startup' },
    ],
  },
  {
    key: 'herbstluftwm', groupKey: 'Window Managers',
    files: [
      { path: '~/.config/herbstluftwm/autostart', title: 'herbstluftwm autostart' },
      { path: '~/.config/herbstluftwm/keybindings', title: 'herbstluftwm keys' },
    ],
  },
  {
    key: 'qtile', groupKey: 'Window Managers',
    files: [{ path: '~/.config/qtile/config.py', title: 'Qtile config' }],
  },
  {
    key: 'xmonad', groupKey: 'Window Managers',
    files: [{ path: '~/.xmonad/xmonad.hs', title: 'XMonad config' }],
  },
  {
    key: 'labwc', groupKey: 'Window Managers',
    files: [
      { path: '~/.config/labwc/rc.xml', title: 'Labwc config' },
      { path: '~/.config/labwc/autostart', title: 'Labwc autostart' },
      { path: '~/.config/labwc/menu.xml', title: 'Labwc menu' },
    ],
  },
  {
    key: 'river', groupKey: 'Window Managers',
    files: [{ path: '~/.config/river/init', title: 'River init' }],
  },
  {
    key: 'cage-break', groupKey: 'Window Managers',
    files: [{ path: '~/.config/cage/config', title: 'Cage config' }],
  },

  // ── Terminals ────────────────────────────────────────────────────────────
  {
    key: 'kitty', groupKey: 'Terminals',
    files: [
      { path: '~/.config/kitty/kitty.conf', title: 'Kitty config' },
      { path: '~/.config/kitty/theme.conf', title: 'Kitty theme' },
    ],
    dirs: [{ path: '~/.config/kitty/conf.d', pattern: '\\.conf$', prefix: 'Kitty' }],
  },
  {
    key: 'alacritty', groupKey: 'Terminals',
    files: [
      { path: '~/.config/alacritty/alacritty.toml', title: 'Alacritty config (TOML)' },
      { path: '~/.config/alacritty/alacritty.yml', title: 'Alacritty config (YAML)' },
    ],
  },
  {
    key: 'wezterm', groupKey: 'Terminals',
    files: [
      { path: '~/.config/wezterm/wezterm.lua', title: 'WezTerm config (Lua)' },
      { path: '~/.config/wezterm/wezterm.toml', title: 'WezTerm config (TOML)' },
    ],
  },
  {
    key: 'foot', groupKey: 'Terminals',
    files: [{ path: '~/.config/foot/foot.ini', title: 'Foot config' }],
  },
  {
    key: 'xterm', groupKey: 'Terminals',
    files: [
      { path: '~/.Xresources', title: 'X resources (xterm/urxvt)' },
      { path: '~/.Xdefaults', title: 'X defaults' },
    ],
  },
  {
    key: 'konsole', groupKey: 'Terminals',
    dirs: [
      { path: '~/.local/share/konsole', pattern: '\\.profile$', prefix: 'Konsole profile' },
      { path: '~/.local/share/konsole', pattern: '\\.colorscheme$', prefix: 'Konsole colors' },
    ],
  },
  {
    key: 'xfce4-terminal', groupKey: 'Terminals',
    files: [{ path: '~/.config/xfce4/terminal/terminalrc', title: 'XFCE Terminal config' }],
  },
  {
    key: 'terminator', groupKey: 'Terminals',
    files: [{ path: '~/.config/terminator/config', title: 'Terminator config' }],
  },
  {
    key: 'tilix', groupKey: 'Terminals',
    dirs: [{ path: '~/.config/tilix/schemes', pattern: '\\.json$', prefix: 'Tilix scheme' }],
  },

  // ── Shells ────────────────────────────────────────────────────────────────
  {
    key: 'bash', groupKey: 'Shells',
    files: [
      { path: '~/.bashrc', title: 'Bash rc' },
      { path: '~/.bash_profile', title: 'Bash profile' },
      { path: '~/.bash_aliases', title: 'Bash aliases' },
      { path: '~/.bash_logout', title: 'Bash logout' },
      { path: '~/.profile', title: 'Login profile' },
      { path: '/etc/bash.bashrc', title: 'System Bash rc' },
    ],
  },
  {
    key: 'zsh', groupKey: 'Shells',
    files: [
      { path: '~/.zshrc', title: 'Zsh rc' },
      { path: '~/.zshenv', title: 'Zsh env' },
      { path: '~/.zprofile', title: 'Zsh profile' },
      { path: '~/.zlogin', title: 'Zsh login' },
      { path: '/etc/zsh/zshenv', title: 'System Zsh env' },
    ],
  },
  {
    key: 'fish', groupKey: 'Shells',
    files: [{ path: '~/.config/fish/config.fish', title: 'Fish config' }],
    dirs: [{ path: '~/.config/fish/conf.d', pattern: '\\.fish$', prefix: 'Fish' }],
  },
  {
    key: 'nushell', groupKey: 'Shells',
    files: [
      { path: '~/.config/nushell/config.nu', title: 'Nushell config' },
      { path: '~/.config/nushell/env.nu', title: 'Nushell env' },
    ],
  },
  {
    key: 'tcsh', groupKey: 'Shells',
    files: [{ path: '~/.tcshrc', title: 'Tcsh rc' }, { path: '~/.cshrc', title: 'Csh rc' }],
  },

  // ── Editors ───────────────────────────────────────────────────────────────
  {
    key: 'neovim', groupKey: 'Editors',
    files: [
      { path: '~/.config/nvim/init.lua', title: 'Neovim init (Lua)' },
      { path: '~/.config/nvim/init.vim', title: 'Neovim init (VimL)' },
    ],
    dirs: [{ path: '~/.config/nvim/lua', pattern: '\\.lua$', prefix: 'Neovim Lua', limit: 12 }],
  },
  {
    key: 'vim', groupKey: 'Editors',
    files: [
      { path: '~/.vimrc', title: 'Vim rc' },
      { path: '~/.gvimrc', title: 'GVim rc' },
      { path: '/etc/vim/vimrc', title: 'System Vim rc' },
    ],
  },
  {
    key: 'emacs', groupKey: 'Editors',
    files: [
      { path: '~/.emacs.d/init.el', title: 'Emacs init' },
      { path: '~/.emacs', title: 'Emacs rc' },
    ],
  },
  {
    key: 'helix', groupKey: 'Editors',
    files: [
      { path: '~/.config/helix/config.toml', title: 'Helix config' },
      { path: '~/.config/helix/languages.toml', title: 'Helix languages' },
    ],
  },
  {
    key: 'nano', groupKey: 'Editors',
    files: [{ path: '~/.nanorc', title: 'Nano rc' }, { path: '/etc/nanorc', title: 'System nanorc' }],
  },
  {
    key: 'micro', groupKey: 'Editors',
    files: [
      { path: '~/.config/micro/settings.json', title: 'Micro settings' },
      { path: '~/.config/micro/bindings.json', title: 'Micro bindings' },
    ],
  },
  {
    key: 'vscode', groupKey: 'Editors',
    files: [{ path: '~/.config/Code/User/settings.json', title: 'VS Code settings' }],
  },

  // ── Desktop / appearance ─────────────────────────────────────────────────
  {
    key: 'gtk', groupKey: 'Desktop',
    files: [
      { path: '~/.config/gtk-3.0/settings.ini', title: 'GTK 3 settings' },
      { path: '~/.config/gtk-4.0/settings.ini', title: 'GTK 4 settings' },
      { path: '~/.gtkrc-2.0', title: 'GTK 2 settings' },
      { path: '/etc/gtk-3.0/settings.ini', title: 'System GTK 3 settings' },
    ],
  },
  {
    key: 'qt', groupKey: 'Desktop',
    files: [
      { path: '~/.config/qt5ct/qt5ct.conf', title: 'Qt5ct config' },
      { path: '~/.config/qt6ct/qt6ct.conf', title: 'Qt6ct config' },
    ],
  },
  {
    key: 'kde', groupKey: 'Desktop',
    files: [
      { path: '~/.config/kdeglobals', title: 'KDE globals' },
      { path: '~/.config/kwinrc', title: 'KWin config' },
      { path: '~/.config/plasma-org.kde.plasma.desktop-appletsrc', title: 'Plasma desktop' },
      { path: '~/.config/konsolerc', title: 'Konsole settings' },
    ],
  },
  {
    key: 'xfce', groupKey: 'Desktop',
    dirs: [{ path: '~/.config/xfce4/xfconf/xfce-perchannel-xml', pattern: '\\.xml$', prefix: 'XFCE', limit: 12 }],
  },
  {
    key: 'nitrogen', groupKey: 'Desktop',
    files: [
      { path: '~/.config/nitrogen/bg-saved.cfg', title: 'Nitrogen wallpapers' },
      { path: '~/.config/nitrogen/nitrogen.cfg', title: 'Nitrogen config' },
    ],
  },

  // ── System / boot ────────────────────────────────────────────────────────
  {
    key: 'grub', groupKey: 'System',
    files: [
      { path: '/etc/default/grub', title: 'GRUB default' },
    ],
    dirs: [{ path: '/etc/default/grub.d', pattern: '\\.cfg$', prefix: 'GRUB' }],
  },
  {
    key: 'fstab', groupKey: 'System',
    files: [
      { path: '/etc/fstab', title: 'Filesystem table' },
      { path: '/etc/crypttab', title: 'Encrypted volumes' },
    ],
  },
  {
    key: 'environment', groupKey: 'System',
    files: [
      { path: '/etc/environment', title: 'System environment' },
      { path: '/etc/profile', title: 'System profile' },
      { path: '/etc/locale.conf', title: 'Locale config' },
      { path: '/etc/vconsole.conf', title: 'Console config' },
      { path: '/etc/locale.gen', title: 'Locale generation' },
      { path: '/etc/timezone', title: 'Timezone' },
    ],
  },
  {
    key: 'sysctl', groupKey: 'System',
    files: [{ path: '/etc/sysctl.conf', title: 'Kernel parameters' }],
    dirs: [{ path: '/etc/sysctl.d', pattern: '\\.conf$', prefix: 'sysctl', limit: 12 }],
  },
  {
    key: 'systemd', groupKey: 'System',
    files: [
      { path: '/etc/systemd/system.conf', title: 'systemd system.conf' },
      { path: '/etc/systemd/user.conf', title: 'systemd user.conf' },
      { path: '/etc/systemd/journald.conf', title: 'systemd journald.conf' },
      { path: '/etc/systemd/resolved.conf', title: 'systemd resolved.conf' },
      { path: '/etc/systemd/logind.conf', title: 'systemd logind.conf' },
      { path: '/etc/systemd/timesyncd.conf', title: 'systemd timesyncd.conf' },
    ],
  },
  {
    key: 'modprobe', groupKey: 'System',
    dirs: [{ path: '/etc/modprobe.d', pattern: '\\.conf$', prefix: 'modprobe', limit: 12 }],
  },
  {
    key: 'udev', groupKey: 'System',
    dirs: [{ path: '/etc/udev/rules.d', pattern: '\\.rules$', prefix: 'udev', limit: 12 }],
  },
  {
    key: 'mkinitcpio', groupKey: 'System',
    files: [
      { path: '/etc/mkinitcpio.conf', title: 'mkinitcpio config' },
      { path: '/etc/kernel/cmdline', title: 'Kernel command line' },
    ],
    dirs: [{ path: '/etc/mkinitcpio.d', pattern: '\\.preset$', prefix: 'mkinitcpio', limit: 8 }],
  },
  {
    key: 'sudo', groupKey: 'Security',
    files: [{ path: '/etc/sudoers', title: 'sudoers' }],
    dirs: [{ path: '/etc/sudoers.d', prefix: 'sudoers', limit: 8 }],
  },
  {
    key: 'security', groupKey: 'Security',
    files: [
      { path: '/etc/security/limits.conf', title: 'Resource limits' },
      { path: '/etc/login.defs', title: 'Login defaults' },
      { path: '/etc/pam.conf', title: 'PAM config' },
    ],
    dirs: [{ path: '/etc/pam.d', prefix: 'PAM', limit: 12 }],
  },
  {
    key: 'ssh', groupKey: 'Security',
    files: [
      { path: '/etc/ssh/sshd_config', title: 'SSH daemon config' },
      { path: '/etc/ssh/ssh_config', title: 'SSH client config (system)' },
      { path: '~/.ssh/config', title: 'SSH client config (user)' },
    ],
    dirs: [{ path: '/etc/ssh/sshd_config.d', pattern: '\\.conf$', prefix: 'sshd', limit: 8 }],
  },
  {
    key: 'display-manager', groupKey: 'System',
    files: [
      { path: '/etc/gdm3/custom.conf', title: 'GDM config' },
      { path: '/etc/gdm/custom.conf', title: 'GDM config' },
      { path: '/etc/sddm.conf', title: 'SDDM config' },
      { path: '/etc/lightdm/lightdm.conf', title: 'LightDM config' },
    ],
    dirs: [
      { path: '/etc/sddm.conf.d', pattern: '\\.conf$', prefix: 'SDDM', limit: 8 },
      { path: '/etc/lightdm/lightdm.conf.d', pattern: '\\.conf$', prefix: 'LightDM', limit: 8 },
    ],
  },
  {
    key: 'xorg', groupKey: 'System',
    files: [{ path: '/etc/X11/xorg.conf', title: 'Xorg config' }],
    dirs: [{ path: '/etc/X11/xorg.conf.d', pattern: '\\.conf$', prefix: 'Xorg', limit: 12 }],
  },
  {
    key: 'cron', groupKey: 'System',
    dirs: [{ path: '/etc/cron.d', prefix: 'cron', limit: 8 }],
  },

  // ── Network ───────────────────────────────────────────────────────────────
  {
    key: 'hosts', groupKey: 'Network',
    files: [
      { path: '/etc/hosts', title: 'Hosts' },
      { path: '/etc/hostname', title: 'Hostname' },
      { path: '/etc/resolv.conf', title: 'DNS resolvers' },
      { path: '/etc/nsswitch.conf', title: 'Name service switch' },
    ],
  },
  {
    key: 'networkmanager', groupKey: 'Network',
    files: [{ path: '/etc/NetworkManager/NetworkManager.conf', title: 'NetworkManager config' }],
    dirs: [{ path: '/etc/NetworkManager/conf.d', pattern: '\\.conf$', prefix: 'NetworkManager', limit: 8 }],
  },
  {
    key: 'firewalld', groupKey: 'Network',
    files: [{ path: '/etc/firewalld/firewalld.conf', title: 'firewalld config' }],
  },
  {
    key: 'dnsmasq', groupKey: 'Network',
    files: [{ path: '/etc/dnsmasq.conf', title: 'dnsmasq config' }],
    dirs: [{ path: '/etc/dnsmasq.d', pattern: '\\.conf$', prefix: 'dnsmasq', limit: 8 }],
  },

  // ── Package managers ──────────────────────────────────────────────────────
  {
    key: 'pacman', groupKey: 'Package Managers',
    files: [
      { path: '/etc/pacman.conf', title: 'pacman config (Arch)' },
      { path: '/etc/pacman.d/mirrorlist', title: 'Arch mirrorlist' },
    ],
  },
  {
    key: 'apt', groupKey: 'Package Managers',
    files: [
      { path: '/etc/apt/sources.list', title: 'APT sources (Debian/Ubuntu)' },
      { path: '/etc/apt/apt.conf', title: 'APT config' },
    ],
    dirs: [
      { path: '/etc/apt/sources.list.d', pattern: '\\.(list|sources)$', prefix: 'APT source', limit: 10 },
      { path: '/etc/apt/apt.conf.d', pattern: '', prefix: 'APT', limit: 10 },
    ],
  },
  {
    key: 'dnf', groupKey: 'Package Managers',
    files: [{ path: '/etc/dnf/dnf.conf', title: 'DNF config (Fedora/RHEL)' }],
    dirs: [{ path: '/etc/yum.repos.d', pattern: '\\.repo$', prefix: 'yum repo', limit: 10 }],
  },
  {
    key: 'zypp', groupKey: 'Package Managers',
    files: [{ path: '/etc/zypp/zypp.conf', title: 'ZYpp config (openSUSE)' }],
    dirs: [{ path: '/etc/zypp/repos.d', pattern: '\\.repo$', prefix: 'zypp repo', limit: 10 }],
  },

  // ── Audio ─────────────────────────────────────────────────────────────────
  {
    key: 'pipewire', groupKey: 'Audio',
    files: [
      { path: '~/.config/pipewire/pipewire.conf', title: 'PipeWire config (user)' },
      { path: '/etc/pipewire/pipewire.conf', title: 'PipeWire config (system)' },
      { path: '~/.config/wireplumber/wireplumber.conf', title: 'WirePlumber config' },
    ],
  },
  {
    key: 'pulseaudio', groupKey: 'Audio',
    files: [
      { path: '~/.config/pulse/client.conf', title: 'PulseAudio client (user)' },
      { path: '/etc/pulse/client.conf', title: 'PulseAudio client (system)' },
      { path: '/etc/pulse/daemon.conf', title: 'PulseAudio daemon' },
    ],
  },
  {
    key: 'alsa', groupKey: 'Audio',
    files: [
      { path: '~/.asoundrc', title: 'ALSA user config' },
      { path: '/etc/asound.conf', title: 'ALSA system config' },
    ],
  },

  // ── Fonts / development ──────────────────────────────────────────────────
  {
    key: 'fontconfig', groupKey: 'Fonts',
    files: [
      { path: '~/.config/fontconfig/fonts.conf', title: 'Fontconfig (user)' },
      { path: '/etc/fonts/fonts.conf', title: 'Fontconfig (system)' },
    ],
    dirs: [{ path: '/etc/fonts/conf.d', pattern: '\\.conf$', prefix: 'fontconfig', limit: 10 }],
  },
  {
    key: 'git', groupKey: 'Development',
    files: [
      { path: '~/.gitconfig', title: 'Git config (user)' },
      { path: '~/.config/git/config', title: 'Git config (XDG)' },
      { path: '/etc/gitconfig', title: 'Git config (system)' },
      { path: '~/.gitignore_global', title: 'Global gitignore' },
    ],
  },
  {
    key: 'npm', groupKey: 'Development',
    files: [
      { path: '~/.npmrc', title: 'npm config' },
      { path: '~/.yarnrc.yml', title: 'Yarn config' },
      { path: '~/.config/pnpm/rc', title: 'pnpm config' },
    ],
  },
  {
    key: 'docker', groupKey: 'Development',
    files: [
      { path: '/etc/docker/daemon.json', title: 'Docker daemon config' },
      { path: '~/.docker/config.json', title: 'Docker user config' },
    ],
  },
  {
    key: 'python', groupKey: 'Development',
    files: [
      { path: '~/.config/pip/pip.conf', title: 'pip config' },
      { path: '~/.pythonrc', title: 'Python startup' },
    ],
  },
]

function resolvePath(p: string): string {
  if (p.startsWith('~/')) {
    return path.join(os.homedir(), p.slice(2))
  }
  return p
}

function titleFromPath(p: string): string {
  return path.basename(p)
}

export function scanPresets(): PresetCandidate[] {
  const seen = new Set<string>()
  const found: PresetCandidate[] = []

  const add = (preset: Preset, resolved: string, title: string): void => {
    if (!existsSync(resolved) || seen.has(resolved)) return
    seen.add(resolved)
    found.push({
      presetKey: preset.key,
      path: resolved,
      title,
      groupKey: preset.groupKey,
      requiresRoot: isSystemPath(resolved),
    })
  }

  for (const preset of PRESETS) {
    for (const entry of preset.files ?? []) {
      const file = typeof entry === 'string' ? { path: entry, title: undefined } : entry
      add(preset, resolvePath(file.path), file.title ?? titleFromPath(file.path))
    }

    for (const dir of preset.dirs ?? []) {
      const resolvedDir = resolvePath(dir.path)
      let entries
      try {
        entries = readdirSync(resolvedDir, { withFileTypes: true })
      } catch {
        continue
      }
      const matcher = dir.pattern ? new RegExp(dir.pattern) : null
      const matching = entries
        .filter((e) => e.isFile() && (!matcher || matcher.test(e.name)))
        .sort((a, b) => a.name.localeCompare(b.name))
        .slice(0, dir.limit ?? 8)
      for (const entry of matching) {
        add(preset, path.join(resolvedDir, entry.name), dir.prefix ? `${dir.prefix}: ${entry.name}` : entry.name)
      }
    }
  }

  return found
}
