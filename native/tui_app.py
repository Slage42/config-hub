from __future__ import annotations

from pathlib import Path

from textual.app import App, ComposeResult
from textual.binding import Binding
from textual.containers import Horizontal, Vertical
from textual.theme import Theme
from textual.widgets import (
    Button,
    Footer,
    Header,
    Label,
    ListItem,
    ListView,
    Static,
    TextArea,
)

try:
    from .backend import Backend
except Exception:
    from backend import Backend


def _mix_hex(a: str, b: str, a_percent: float) -> str:
    """Mix two #rrggbb colors (a_percent of a)."""
    def parse(x: str) -> tuple[int, int, int]:
        x = x.lstrip('#')
        return int(x[0:2], 16), int(x[2:4], 16), int(x[4:6], 16)
    try:
        ar, ag, ab = parse(a)
        br, bg, bb = parse(b)
    except Exception:
        return a
    p = max(0.0, min(100.0, a_percent)) / 100.0
    r = round(ar * p + br * (1 - p))
    g = round(ag * p + bg * (1 - p))
    b_ = round(ab * p + bb * (1 - p))
    return f"#{r:02x}{g:02x}{b_:02x}"


def _ryoku_textual_theme(info: dict | None) -> Theme | None:
    if not info:
        return None
    bg = info.get('background') or '#18130b'
    fg = info.get('foreground') or '#ede1d4'
    accent = info.get('accent') or '#f3bd6e'
    dark = info.get('mode') == 'dark'
    # Build a Textual theme that follows Ryoku palette.
    if dark:
        surface = _mix_hex(bg, fg, 88)
        panel = _mix_hex(bg, fg, 78)
        boost = _mix_hex(bg, fg, 64)
    else:
        surface = _mix_hex(bg, fg, 92)
        panel = _mix_hex(bg, fg, 85)
        boost = _mix_hex(bg, fg, 72)
    return Theme(
        name='ryoku',
        primary=accent,
        secondary=_mix_hex(accent, fg, 65),
        accent=accent,
        foreground=fg,
        background=bg,
        surface=surface,
        panel=panel,
        boost=boost,
        warning=_mix_hex(accent, '#ffcc00', 50),
        error='#e06c75' if dark else '#c03545',
        success='#8fbf7a' if dark else '#4a8a3a',
        dark=dark,
    )


class ConfigHubTUI(App):
    CSS = """
    Screen { background: $background; }
    #body { height: 1fr; }
    #left { width: 42; min-width: 30; border: solid $primary 30%; background: $panel; }
    #right { width: 1fr; border: solid $primary 30%; background: $surface; }
    #groups { height: 1fr; background: $panel; }
    ListItem.group-header { background: $boost 35%; color: $primary; text-style: bold; height: auto; }
    ListItem.group-header Label { color: $primary; text-style: bold; }
    ListItem.config-item { height: auto; }
    ListItem.config-item Label { color: $foreground; }
    #path { height: auto; padding: 0 1; color: $text-muted; background: $panel; }
    #editor { height: 1fr; }
    #status { height: auto; padding: 0 1; color: $text-muted; background: $panel; }
    .title { padding: 0 1; text-style: bold; color: $primary; background: $panel; }
    #toolbar { height: auto; padding: 0 1; background: $panel; }
    #toolbar Button { margin-right: 1; }
    ListView > ListItem.--highlight { background: $primary 25%; }
    TextArea { background: $surface; }
    """

    BINDINGS = [
        Binding("ctrl+s", "save", "Save"),
        Binding("ctrl+r", "reload", "Reload"),
        Binding("f5", "scan", "Scan presets"),
        Binding("ctrl+t", "toggle_theme", "Ryoku"),
        Binding("q", "quit", "Quit"),
    ]

    def __init__(self) -> None:
        super().__init__()
        self.backend = Backend()
        self.configs: list[dict] = []
        self.groups: list[dict] = []
        self.current: dict | None = None
        self._ryoku_active = False
        self._ryoku_signature: str | None = None

    def compose(self) -> ComposeResult:
        yield Header(show_clock=False)
        with Horizontal(id="body"):
            with Vertical(id="left"):
                yield Static("Configs", classes="title")
                yield ListView(id="groups")
                with Horizontal(id="toolbar"):
                    yield Button("Scan", id="scan", variant="primary")
                    yield Button("Reload", id="reload")
            with Vertical(id="right"):
                yield Static("No config selected", id="path")
                yield TextArea.code_editor("", language=None, id="editor", show_line_numbers=True)
                yield Static("Ready", id="status")
        yield Footer()

    def on_mount(self) -> None:
        self.title = "Config Hub (TUI)"
        self.sub_title = "manage configs"
        self._apply_ryoku_theme()
        self._refresh_list()
        # Follow the Ryoku palette like the GUI does.
        self.set_interval(5, self._poll_ryoku_theme, name="ryoku-theme")

    def _apply_ryoku_theme(self, info: dict | None = None) -> None:
        """Follow Ryoku theme from ~/.cache/ryoku/colors.json (read-only)."""
        if info is None:
            try:
                info = self.backend.theme_ryoku()
            except Exception:
                info = None
        theme = _ryoku_textual_theme(info)
        if theme is not None:
            try:
                self.register_theme(theme)
            except Exception:
                pass
            self.theme = "ryoku"
            self._ryoku_active = True
            self._ryoku_signature = repr(info)
            self.sub_title = "ryoku theme"
        else:
            self.theme = "textual-dark"
            self._ryoku_active = False
            self._ryoku_signature = None
            self.sub_title = "textual-dark (ryoku palette not found)"

    def _poll_ryoku_theme(self) -> None:
        if not self._ryoku_active:
            return
        try:
            info = self.backend.theme_ryoku()
        except Exception:
            return
        signature = repr(info)
        if signature != self._ryoku_signature:
            self._apply_ryoku_theme(info)
            self._set_status("Theme updated from Ryoku palette")

    def action_toggle_theme(self) -> None:
        # Toggle between Ryoku-following theme and textual-dark.
        if self._ryoku_active:
            # Refresh ryoku in case palette changed, else fall back/toggle off.
            try:
                info = self.backend.theme_ryoku()
            except Exception:
                info = None
            if info and self.theme == "ryoku":
                self.theme = "textual-dark"
                self._ryoku_active = False
                self.sub_title = "textual-dark"
                self._set_status("Theme: textual-dark (Ctrl+T to follow Ryoku)")
                return
        self._apply_ryoku_theme()
        self._set_status(f"Theme: {self.theme}")

    def _set_status(self, msg: str) -> None:
        self.query_one("#status", Static).update(msg)

    def _refresh_list(self) -> None:
        self.groups = self.backend.groups_list()
        self.configs = self.backend.configs_list()
        by_group: dict[str | None, list[dict]] = {}
        for c in self.configs:
            by_group.setdefault(c.get("groupId"), []).append(c)
        lv = self.query_one("#groups", ListView)
        lv.clear()
        # ungrouped
        for c in by_group.get(None, []):
            item = ListItem(Label(f"• {c['title']}"), classes="config-item")
            item.data = c["id"]  # type: ignore[attr-defined]
            lv.append(item)
        for g in self.groups:
            items = by_group.get(g["id"], [])
            if not items:
                continue
            header = ListItem(Label(f"▾ {g['title']}"), classes="group-header")
            header.data = None  # type: ignore[attr-defined]
            lv.append(header)
            for c in items:
                item = ListItem(Label(f"    {c['title']}"), classes="config-item")
                item.data = c["id"]  # type: ignore[attr-defined]
                lv.append(item)
        if not self.configs:
            lv.append(ListItem(Label("(no configs - press F5 to scan)")))
        self._set_status(f"{len(self.configs)} configs, {len(self.groups)} groups")

    def on_list_view_selected(self, event: ListView.Selected) -> None:
        cid = getattr(event.item, "data", None)
        if not cid:
            return
        self._open_config(cid)

    def _open_config(self, cid: str) -> None:
        try:
            res = self.backend.files_read(cid)
        except Exception as e:
            self._set_status(f"Read error: {e}")
            return
        config = self.backend.db.get_config(cid)
        if not config:
            self._set_status("Config not found")
            return
        self.current = config
        self.query_one("#path", Static).update(config["path"])
        editor = self.query_one("#editor", TextArea)
        editor.load_text("" if res is None else res["content"])
        editor.focus()
        self._set_status(f"Opened {config['title']} ({config['path']})" + ("" if res is not None else " [missing file]"))

    def on_button_pressed(self, event: Button.Pressed) -> None:
        if event.button.id == "scan":
            self.action_scan()
        elif event.button.id == "reload":
            self.action_reload()

    def action_save(self) -> None:
        if not self.current:
            self._set_status("No config selected")
            return
        editor = self.query_one("#editor", TextArea)
        try:
            self.backend.files_save(self.current["id"], editor.text)
            self._set_status(f"Saved: {self.current['path']}")
        except Exception as e:
            self._set_status(f"Save error: {e}")

    def action_reload(self) -> None:
        if self.current:
            self._open_config(self.current["id"])
        else:
            self._refresh_list()
            self._set_status("Reloaded list")

    def action_scan(self) -> None:
        try:
            found = self.backend.presets_scan()
        except Exception as e:
            self._set_status(f"Scan error: {e}")
            return
        existing_paths = {c["path"] for c in self.backend.configs_list()}
        groups = {g["title"]: g for g in self.backend.groups_list()}
        added = 0
        for p in found:
            if p["path"] in existing_paths:
                continue
            gtitle = p.get("groupKey") or "Other"
            g = groups.get(gtitle)
            if not g:
                g = self.backend.groups_create(gtitle)
                groups[gtitle] = g
            self.backend.configs_create(p["title"], p["path"], g["id"])
            existing_paths.add(p["path"])
            added += 1
        self._refresh_list()
        self._set_status(f"Scan complete: {len(found)} found, {added} added")


def main() -> int:
    app = ConfigHubTUI()
    app.run()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
