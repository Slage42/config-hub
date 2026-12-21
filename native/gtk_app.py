from __future__ import annotations

import json
import os
import signal
import sys
import threading
from pathlib import Path

import gi

gi.require_version('Gtk', '3.0')
gi.require_version('Gdk', '3.0')
gi.require_version('WebKit2', '4.1')
from gi.repository import Gdk, GLib, Gtk, WebKit2  # noqa: E402

from backend import Backend

ROOT = Path(__file__).resolve().parents[1]
DIST_INDEX = ROOT / 'out' / 'renderer' / 'index.html'
DEV_INDEX = ROOT / 'src' / 'renderer' / 'index.html'


class NativeApp:
    def __init__(self) -> None:
        self.backend = Backend()
        self.window = Gtk.Window(title='Config Hub')
        self.window.set_default_size(1400, 900)
        self.window.set_size_request(900, 650)
        self.window.connect('destroy', Gtk.main_quit)

        # Enable RGBA so transparent CSS areas can reveal the desktop wallpaper.
        screen = self.window.get_screen()
        visual = screen.get_rgba_visual()
        if visual:
            self.window.set_visual(visual)
        self.window.set_app_paintable(True)

        content_manager = WebKit2.UserContentManager()
        content_manager.register_script_message_handler('configHub')
        content_manager.connect('script-message-received::configHub', self._on_message)
        self.webview = WebKit2.WebView.new_with_user_content_manager(content_manager)
        try:
            rgba = Gdk.RGBA()
            rgba.parse('rgba(0,0,0,0)')
            self.webview.set_background_color(rgba)
        except Exception:
            pass

        settings = self.webview.get_settings()
        settings.set_enable_developer_extras(True)
        settings.set_allow_file_access_from_file_urls(True)
        settings.set_allow_universal_access_from_file_urls(True)

        # Install bridge as a user script (runs at document start) when supported.
        try:
            bridge_js = r'''
(function(){
  window.__configHubNative = true;
  window.__configHubPending = window.__configHubPending || {};
  window.__configHubInvoke = function(channel, payload) {
    return new Promise((resolve, reject) => {
      const id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      window.__configHubPending[id] = {resolve, reject};
      try {
        window.webkit.messageHandlers.configHub.postMessage(JSON.stringify({id, channel, payload}));
      } catch (e) {
        delete window.__configHubPending[id];
        reject(e);
      }
    });
  };
  window.__configHubResolve = function(id, ok, value) {
    const p = window.__configHubPending[id];
    if (!p) return;
    delete window.__configHubPending[id];
    if (ok) p.resolve(value); else p.reject(new Error(String(value)));
  };
})();
'''
            script = None
            try:
                script = WebKit2.UserScript(
                    bridge_js,
                    WebKit2.UserContentInjectedFrames.ALL_FRAMES,
                    WebKit2.UserScriptInjectionTime.START,
                    None,
                    None,
                )
            except Exception:
                try:
                    script = WebKit2.UserScript.new(
                        bridge_js,
                        WebKit2.UserContentInjectedFrames.ALL_FRAMES,
                        WebKit2.UserScriptInjectionTime.START,
                        None,
                        None,
                    )
                except Exception:
                    script = None
            if script is not None:
                content_manager.add_script(script)
        except Exception:
            pass

        self.webview.connect('decide-policy', self._on_decide_policy)
        self.webview.connect('load-changed', self._on_load_changed)
        self.window.add(self.webview)

        index = DIST_INDEX if DIST_INDEX.exists() else DEV_INDEX
        self.webview.load_uri(index.resolve().as_uri())


    def _on_load_changed(self, webview, load_event):
        # Re-inject bridge on every document load so window.__configHubInvoke
        # always exists (WebKitGTK user scripts can be unreliable across versions).
        if load_event in (WebKit2.LoadEvent.STARTED, WebKit2.LoadEvent.COMMITTED, WebKit2.LoadEvent.FINISHED):
            self._inject_bridge()

    def _inject_bridge(self):
        bridge_js = r"""
(function(){
  if (window.__configHubNative && window.__configHubInvoke) return;
  window.__configHubNative = true;
  window.__configHubPending = window.__configHubPending || {};
  window.__configHubInvoke = function(channel, payload) {
    return new Promise((resolve, reject) => {
      const id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      window.__configHubPending[id] = {resolve, reject};
      try {
        window.webkit.messageHandlers.configHub.postMessage(JSON.stringify({id, channel, payload}));
      } catch (e) {
        delete window.__configHubPending[id];
        reject(e);
      }
    });
  };
  window.__configHubResolve = function(id, ok, value) {
    const p = window.__configHubPending[id];
    if (!p) return;
    delete window.__configHubPending[id];
    if (ok) p.resolve(value); else p.reject(new Error(String(value)));
  };
})();
"""
        try:
            self.webview.run_javascript(bridge_js, None, None, None)
        except Exception:
            pass

    def _on_decide_policy(self, webview, decision, decision_type):
        # Keep navigation inside the app.
        if decision_type == WebKit2.PolicyDecisionType.NAVIGATION_ACTION:
            nav = decision.get_navigation_action()
            req = nav.get_request()
            uri = req.get_uri() or ''
            if uri.startswith('file://') or uri == 'about:blank':
                decision.use()
                return False
            # open external? ignore for now
            decision.ignore()
            return True
        return False

    def _on_message(self, content_manager, js_result):
        raw = None
        # WebKit2 4.1 (GTK3): JavascriptResult.get_js_value() -> JSCValue
        try:
            js_value = js_result.get_js_value()
            if hasattr(js_value, 'to_string'):
                raw = js_value.to_string()
            elif hasattr(js_value, 'to_json'):
                raw = js_value.to_json(0)
        except Exception:
            pass
        # Older variants
        if raw is None:
            try:
                js_value = js_result.get_javascript_value()
                raw = js_value.to_string()
            except Exception:
                pass
        if raw is None:
            return
        try:
            msg = json.loads(raw)
        except Exception:
            # Some runtimes pass an already-unwrapped string.
            if isinstance(raw, str):
                try:
                    msg = json.loads(raw)
                except Exception:
                    return
            else:
                return
        msg_id = msg.get('id')
        channel = msg.get('channel')
        payload = msg.get('payload')

        def work() -> None:
            try:
                result = self._dispatch(channel, payload)
                GLib.idle_add(self._resolve, msg_id, True, result)
            except Exception as e:
                import traceback
                traceback.print_exc()
                GLib.idle_add(self._resolve, msg_id, False, str(e))

        threading.Thread(target=work, daemon=True).start()

    def _resolve(self, msg_id, ok: bool, value: Any) -> bool:
        payload = json.dumps(value, ensure_ascii=False)
        if ok:
            script = f"window.__configHubResolve && window.__configHubResolve({json.dumps(msg_id)}, true, {payload});"
        else:
            script = f"window.__configHubResolve && window.__configHubResolve({json.dumps(msg_id)}, false, {json.dumps(str(value))});"
        try:
            self.webview.run_javascript(script, None, None, None)
        except Exception:
            pass
        return False

    def _dispatch(self, channel: str, payload: Any) -> Any:
        b = self.backend
        p = payload or {}
        # groups
        if channel == 'groups:list': return b.groups_list()
        if channel == 'groups:create': return b.groups_create(p['title'])
        if channel == 'groups:update': return b.groups_update(p['id'], p['title'])
        if channel == 'groups:delete': return b.groups_delete(p['id'])
        if channel == 'groups:move': return b.groups_move(p['id'], p['overId'])
        # configs
        if channel == 'configs:list': return b.configs_list()
        if channel == 'configs:create': return b.configs_create(p['title'], p['path'], p.get('groupId'), p.get('editorMode', 'inherit'), p.get('terminalEditor'))
        if channel == 'configs:update': return b.configs_update(p['id'], p['title'])
        if channel == 'configs:delete': return b.configs_delete(p['id'])
        if channel == 'configs:move': return b.configs_move(p['id'], p['overId'])
        # settings
        if channel == 'settings:get': return b.settings_get()
        if channel == 'settings:set':
            return b.settings_set(p['key'], p['value'])
        # theme/presets/files/backups/workspace
        if channel == 'theme:ryoku': return b.theme_ryoku()
        if channel == 'presets:scan': return b.presets_scan()
        if channel == 'files:read': return b.files_read(p['id'])
        if channel == 'files:save': return b.files_save(p['id'], p['content'])
        if channel == 'files:check': return b.files_check()
        if channel == 'backups:list': return b.backups_list()
        if channel == 'backups:delete': return b.backups_delete(p['id'])
        if channel == 'workspace:list': return b.workspace_list()
        if channel == 'workspace:save': return b.workspace_save(p.get('panes', []), p.get('activePaneId'), p.get('maximizedPaneId'))
        # terminals - not implemented in native GTK shell (use external terminal/editor)
        if channel in ('terminals:create', 'terminals:write', 'terminals:resize', 'terminals:kill'):
            # The in-app editor is the native path; terminal PTY is an Electron-only feature.
            if channel == 'terminals:create':
                # Best-effort: open in system terminal emulator.
                cmd = p.get('command')
                args = p.get('args', [])
                if cmd and cmd in {'vim', 'nvim', 'nano', 'helix'}:
                    term = os.environ.get('TERMINAL') or shutil_which_any(['kitty', 'alacritty', 'foot', 'wezterm', 'xterm'])
                    if term:
                        import subprocess
                        subprocess.Popen([term, '-e', cmd, *args])
                        return {'ok': True}
                raise RuntimeError('Terminal PTY is not available in native mode. Use the built-in editor, or install a terminal emulator.')
            return {'ok': True}
        raise RuntimeError(f'Unknown channel: {channel}')

    def run(self) -> int:
        signal.signal(signal.SIGINT, signal.SIG_DFL)
        self.window.show_all()
        Gtk.main()
        return 0


def shutil_which_any(names: list[str]) -> str | None:
    import shutil
    for n in names:
        p = shutil.which(n)
        if p:
            return p
    return None


def main() -> int:
    # Prefer X11 backend for opacity if available? No, respect user's session.
    app = NativeApp()
    return app.run()


if __name__ == '__main__':
    raise SystemExit(main())
