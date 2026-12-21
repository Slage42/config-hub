from __future__ import annotations

import hashlib
import json
import os
import shutil
import sqlite3
import subprocess
import threading
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

APP_DIR = Path(os.environ.get('XDG_CONFIG_HOME', Path.home() / '.config')) / 'config-hub'
DB_PATH = APP_DIR / 'app.db'
BACKUP_DIR = APP_DIR / 'backups'
RYOKU_COLORS = Path.home() / '.cache' / 'ryoku' / 'colors.json'

ALLOWED_EDITORS = {'vim', 'nvim', 'nano', 'helix'}


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')


def is_system_path(target: str) -> bool:
    import re
    return re.match(r'^(?:/etc|/usr|/boot|/lib|/sbin|/var/lib|/var/cache|/run/(?!user/))', target) is not None


def _run(cmd: list[str], input_bytes: bytes | None = None) -> subprocess.CompletedProcess[bytes]:
    return subprocess.run(cmd, input=input_bytes, stdout=subprocess.PIPE, stderr=subprocess.PIPE)


def run_privileged(args: list[str], input_bytes: bytes | None = None) -> tuple[str, str, int]:
    if os.geteuid() == 0:
        p = _run(args, input_bytes)
        return p.stdout.decode('utf-8', errors='replace'), p.stderr.decode('utf-8', errors='replace'), p.returncode
    pkexec = shutil.which('pkexec')
    last = None
    if pkexec:
        p = _run([pkexec, '--', *args], input_bytes)
        last = p
        if p.returncode == 0:
            return p.stdout.decode('utf-8', errors='replace'), p.stderr.decode('utf-8', errors='replace'), p.returncode
    sudo = shutil.which('sudo')
    if sudo:
        p = _run([sudo, '-n', *args], input_bytes)
        if p.returncode == 0:
            return p.stdout.decode('utf-8', errors='replace'), p.stderr.decode('utf-8', errors='replace'), p.returncode
        last = p
    if last is not None:
        detail = last.stderr.decode('utf-8', errors='replace').strip()
        raise RuntimeError(f'Privileged command failed ({last.returncode}): {detail or "permission denied"}')
    raise RuntimeError('No privileged runner available (pkexec/sudo missing)')


def read_file_maybe_root(target: str) -> str | None:
    path = Path(target)
    try:
        real = str(path.resolve())
    except Exception:
        real = target
    if not os.path.exists(real):
        return None
    try:
        return Path(real).read_text(encoding='utf-8', errors='replace')
    except PermissionError:
        if not is_system_path(real):
            raise
        cat = shutil.which('cat') or '/usr/bin/cat'
        out, err, code = run_privileged([cat, real])
        if code != 0:
            raise RuntimeError(err.strip() or 'Failed to read file with elevated rights')
        return out


def write_file_maybe_root(target: str, content: str) -> None:
    path = Path(target)
    real = str(path.resolve()) if path.exists() else target
    data = content.encode('utf-8')
    if is_system_path(real):
        tee = shutil.which('tee') or '/usr/bin/tee'
        out, err, code = run_privileged([tee, real], data)
        if code != 0:
            raise RuntimeError(err.strip() or 'Failed to write file with elevated rights')
        return
    # atomic write
    parent = Path(real).parent
    parent.mkdir(parents=True, exist_ok=True)
    tmp = parent / f'.{Path(real).name}.{os.getpid()}.{int(time.time()*1000)}.tmp'
    tmp.write_bytes(data)
    try:
        if os.path.exists(real):
            os.chmod(tmp, os.stat(real).st_mode)
        os.replace(tmp, real)
    except Exception:
        try:
            tmp.unlink()
        except Exception:
            pass
        raise


def stat_path(target: str) -> dict[str, Any]:
    try:
        real = str(Path(target).resolve())
        st = os.stat(real)
        return {'exists': True, 'mtimeMs': st.st_mtime * 1000, 'size': st.st_size, 'mode': st.st_mode, 'realPath': real}
    except FileNotFoundError:
        return {'exists': False, 'mtimeMs': None, 'size': None, 'mode': None, 'realPath': None}


class DB:
    def __init__(self, db_path: Path = DB_PATH):
        self.db_path = db_path
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._local = threading.local()
        # Run migrations once with a dedicated connection.
        conn = self._new_conn()
        try:
            self._migrate(conn)
            conn.commit()
        finally:
            conn.close()

    def _new_conn(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self.db_path))
        conn.row_factory = sqlite3.Row
        conn.execute('PRAGMA journal_mode = WAL')
        conn.execute('PRAGMA foreign_keys = ON')
        return conn

    @property
    def conn(self) -> sqlite3.Connection:
        conn = getattr(self._local, 'conn', None)
        if conn is None:
            conn = self._new_conn()
            self._local.conn = conn
        return conn

    def _migrate(self, conn: sqlite3.Connection) -> None:
        conn.executescript(
            '''
CREATE TABLE IF NOT EXISTS groups (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  system_key TEXT,
  icon TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS configs (
  id TEXT PRIMARY KEY,
  group_id TEXT,
  title TEXT NOT NULL,
  path TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  editor_mode TEXT NOT NULL DEFAULT 'inherit',
  terminal_editor TEXT,
  last_opened_at TEXT,
  file_mtime INTEGER,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS backups (
  id TEXT PRIMARY KEY,
  config_id TEXT,
  source_path TEXT NOT NULL,
  backup_path TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL,
  size INTEGER NOT NULL,
  sha256 TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS workspaces (
  id TEXT PRIMARY KEY,
  panes_json TEXT NOT NULL,
  active_pane_id TEXT,
  maximized_pane_id TEXT,
  updated_at TEXT NOT NULL
);
'''
        )
        cols = {r['name'] for r in conn.execute('PRAGMA table_info(configs)').fetchall()}
        for name, ddl in [
            ('editor_mode', "ALTER TABLE configs ADD COLUMN editor_mode TEXT NOT NULL DEFAULT 'inherit'"),
            ('terminal_editor', "ALTER TABLE configs ADD COLUMN terminal_editor TEXT"),
            ('last_opened_at', "ALTER TABLE configs ADD COLUMN last_opened_at TEXT"),
            ('file_mtime', "ALTER TABLE configs ADD COLUMN file_mtime INTEGER"),
        ]:
            if name not in cols:
                conn.execute(ddl)
        conn.commit()

    # groups
    def list_groups(self) -> list[dict[str, Any]]:
        rows = self.conn.execute('SELECT id, title, system_key, icon, sort_order, created_at, updated_at FROM groups ORDER BY sort_order ASC, created_at ASC').fetchall()
        return [self._group(r) for r in rows]

    def _group(self, r: sqlite3.Row) -> dict[str, Any]:
        return {'id': r['id'], 'title': r['title'], 'systemKey': r['system_key'], 'icon': r['icon'], 'sortOrder': r['sort_order'], 'createdAt': r['created_at'], 'updatedAt': r['updated_at']}

    def create_group(self, title: str) -> dict[str, Any]:
        now = now_iso(); gid = str(uuid.uuid4())
        self.conn.execute('INSERT INTO groups (id, title, system_key, icon, sort_order, created_at, updated_at) VALUES (?, ?, NULL, NULL, 0, ?, ?)', (gid, title, now, now))
        self.conn.commit()
        return self.get_group(gid)

    def get_group(self, gid: str) -> dict[str, Any]:
        r = self.conn.execute('SELECT id, title, system_key, icon, sort_order, created_at, updated_at FROM groups WHERE id = ?', (gid,)).fetchone()
        if not r:
            raise KeyError(gid)
        return self._group(r)

    def update_group(self, gid: str, title: str) -> None:
        now = now_iso()
        cur = self.conn.execute('UPDATE groups SET title = ?, updated_at = ? WHERE id = ?', (title, now, gid))
        self.conn.commit()
        if cur.rowcount == 0:
            raise KeyError(gid)

    def delete_group(self, gid: str) -> None:
        self.conn.execute('DELETE FROM groups WHERE id = ?', (gid,))
        self.conn.commit()

    def move_group(self, gid: str, over_id: str) -> None:
        groups = self.list_groups()
        ids = [g['id'] for g in groups]
        if gid not in ids or over_id not in ids:
            return
        ids.insert(ids.index(over_id), ids.pop(ids.index(gid)))
        for i, id_ in enumerate(ids):
            self.conn.execute('UPDATE groups SET sort_order = ? WHERE id = ?', (i, id_))
        self.conn.commit()

    # configs
    def list_configs(self) -> list[dict[str, Any]]:
        rows = self.conn.execute('SELECT id, group_id, title, path, sort_order, editor_mode, terminal_editor, last_opened_at, file_mtime, created_at, updated_at FROM configs ORDER BY sort_order ASC, created_at ASC').fetchall()
        return [self._config(r) for r in rows]

    def _config(self, r: sqlite3.Row) -> dict[str, Any]:
        return {
            'id': r['id'], 'groupId': r['group_id'], 'title': r['title'], 'path': r['path'],
            'sortOrder': r['sort_order'], 'editorMode': r['editor_mode'], 'terminalEditor': r['terminal_editor'],
            'lastOpenedAt': r['last_opened_at'], 'fileMtime': r['file_mtime'], 'createdAt': r['created_at'], 'updatedAt': r['updated_at'],
        }

    def get_config(self, cid: str) -> dict[str, Any] | None:
        r = self.conn.execute('SELECT id, group_id, title, path, sort_order, editor_mode, terminal_editor, last_opened_at, file_mtime, created_at, updated_at FROM configs WHERE id = ?', (cid,)).fetchone()
        return self._config(r) if r else None

    def create_config(self, title: str, path: str, group_id: str | None, editor_mode: str = 'inherit', terminal_editor: str | None = None) -> dict[str, Any]:
        now = now_iso(); cid = str(uuid.uuid4())
        self.conn.execute('INSERT INTO configs (id, group_id, title, path, sort_order, editor_mode, terminal_editor, last_opened_at, file_mtime, created_at, updated_at) VALUES (?, ?, ?, ?, 0, ?, ?, NULL, NULL, ?, ?)',
                          (cid, group_id, title, path, editor_mode, terminal_editor, now, now))
        self.conn.commit()
        return self.get_config(cid)  # type: ignore

    def update_config(self, cid: str, title: str) -> None:
        now = now_iso()
        cur = self.conn.execute('UPDATE configs SET title = ?, updated_at = ? WHERE id = ?', (title, now, cid))
        self.conn.commit()
        if cur.rowcount == 0:
            raise KeyError(cid)

    def delete_config(self, cid: str) -> None:
        self.conn.execute('DELETE FROM configs WHERE id = ?', (cid,))
        self.conn.commit()

    def move_config(self, cid: str, over_id: str) -> None:
        configs = self.list_configs()
        ids = [c['id'] for c in configs]
        if cid not in ids or over_id not in ids:
            return
        ids.insert(ids.index(over_id), ids.pop(ids.index(cid)))
        for i, id_ in enumerate(ids):
            self.conn.execute('UPDATE configs SET sort_order = ? WHERE id = ?', (i, id_))
        self.conn.commit()

    def update_config_file_mtime(self, cid: str, mtime_ms: float | None) -> None:
        self.conn.execute('UPDATE configs SET file_mtime = ?, updated_at = ? WHERE id = ?', (mtime_ms, now_iso(), cid))
        self.conn.commit()

    # settings
    def get_settings(self) -> dict[str, str]:
        rows = self.conn.execute('SELECT key, value FROM settings').fetchall()
        return {r['key']: r['value'] for r in rows}

    def set_setting(self, key: str, value: str) -> None:
        self.conn.execute('INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', (key, value))
        self.conn.commit()

    # backups
    def list_backups(self) -> list[dict[str, Any]]:
        rows = self.conn.execute('SELECT id, config_id, source_path, backup_path, reason, created_at, size, sha256 FROM backups ORDER BY created_at ASC, id ASC').fetchall()
        return [self._backup(r) for r in rows]

    def _backup(self, r: sqlite3.Row) -> dict[str, Any]:
        return {
            'id': r['id'], 'configId': r['config_id'], 'sourcePath': r['source_path'], 'backupPath': r['backup_path'],
            'reason': r['reason'], 'createdAt': r['created_at'], 'size': r['size'], 'sha256': r['sha256'],
        }

    def insert_backup(self, *, config_id: str | None, source_path: str, backup_path: str, reason: str, created_at: str, size: int, sha256: str) -> dict[str, Any]:
        bid = str(uuid.uuid4())
        self.conn.execute('INSERT INTO backups (id, config_id, source_path, backup_path, reason, created_at, size, sha256) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                          (bid, config_id, source_path, backup_path, reason, created_at, size, sha256))
        self.conn.commit()
        r = self.conn.execute('SELECT id, config_id, source_path, backup_path, reason, created_at, size, sha256 FROM backups WHERE id = ?', (bid,)).fetchone()
        return self._backup(r)

    def delete_backup(self, bid: str) -> None:
        self.conn.execute('DELETE FROM backups WHERE id = ?', (bid,))
        self.conn.commit()

    def prune_backups(self) -> None:
        row = self.conn.execute('SELECT value FROM settings WHERE key = ?', ('backupRetention',)).fetchone()
        retention = 10
        if row:
            try:
                retention = int(row['value'])
            except Exception:
                retention = 10
        if retention < 0:
            return
        backups = self.list_backups()
        for old in backups[:-retention] if len(backups) > retention else []:
            self.delete_backup(old['id'])

    # workspace
    def list_workspace(self) -> dict[str, Any] | None:
        r = self.conn.execute('SELECT id, panes_json, active_pane_id, maximized_pane_id, updated_at FROM workspaces ORDER BY updated_at DESC LIMIT 1').fetchone()
        if not r:
            return None
        return {
            'id': r['id'],
            'panes': json.loads(r['panes_json']),
            'activePaneId': r['active_pane_id'],
            'maximizedPaneId': r['maximized_pane_id'],
            'updatedAt': r['updated_at'],
        }

    def save_workspace(self, panes: list[dict[str, Any]], active_pane_id: str | None, maximized_pane_id: str | None) -> dict[str, Any]:
        now = now_iso()
        existing = self.conn.execute('SELECT id FROM workspaces ORDER BY updated_at DESC LIMIT 1').fetchone()
        wid = existing['id'] if existing else 'main'
        self.conn.execute(
            '''INSERT INTO workspaces (id, panes_json, active_pane_id, maximized_pane_id, updated_at)
               VALUES (?, ?, ?, ?, ?)
               ON CONFLICT(id) DO UPDATE SET panes_json=excluded.panes_json, active_pane_id=excluded.active_pane_id,
                 maximized_pane_id=excluded.maximized_pane_id, updated_at=excluded.updated_at''',
            (wid, json.dumps(panes), active_pane_id, maximized_pane_id, now),
        )
        self.conn.commit()
        return self.list_workspace()  # type: ignore


class Backend:
    def __init__(self) -> None:
        self.db = DB()

    # groups
    def groups_list(self) -> list[dict[str, Any]]:
        return self.db.list_groups()

    def groups_create(self, title: str) -> dict[str, Any]:
        return self.db.create_group(title)

    def groups_update(self, gid: str, title: str) -> dict[str, Any]:
        self.db.update_group(gid, title)
        return {'ok': True}

    def groups_delete(self, gid: str) -> dict[str, Any]:
        self.db.delete_group(gid)
        return {'ok': True}

    def groups_move(self, gid: str, over_id: str) -> dict[str, Any]:
        self.db.move_group(gid, over_id)
        return {'ok': True}

    # configs
    def configs_list(self) -> list[dict[str, Any]]:
        return self.db.list_configs()

    def configs_create(self, title: str, path: str, group_id: str | None, editor_mode: str = 'inherit', terminal_editor: str | None = None) -> dict[str, Any]:
        return self.db.create_config(title, path, group_id, editor_mode, terminal_editor)

    def configs_update(self, cid: str, title: str) -> dict[str, Any]:
        self.db.update_config(cid, title)
        return {'ok': True}

    def configs_delete(self, cid: str) -> dict[str, Any]:
        self.db.delete_config(cid)
        return {'ok': True}

    def configs_move(self, cid: str, over_id: str) -> dict[str, Any]:
        self.db.move_config(cid, over_id)
        return {'ok': True}

    # settings
    def settings_get(self) -> dict[str, Any]:
        return {'values': self.db.get_settings()}

    def settings_set(self, key: str, value: str) -> dict[str, Any]:
        self.db.set_setting(key, value)
        return {'ok': True}

    # files
    def files_read(self, cid: str) -> dict[str, Any] | None:
        config = self.db.get_config(cid)
        if not config:
            raise KeyError(f'Config not found: {cid}')
        content = read_file_maybe_root(config['path'])
        if content is None:
            return None
        return {'path': config['path'], 'content': content}

    def files_save(self, cid: str, content: str) -> dict[str, Any]:
        config = self.db.get_config(cid)
        if not config:
            raise KeyError(f'Config not found: {cid}')
        stat = stat_path(config['path'])
        current = read_file_maybe_root(config['path'])
        if stat['exists'] and stat['realPath'] and current is not None:
            self._create_backup(config['id'], stat['realPath'], 'before-save', current.encode('utf-8'))
        target = stat['realPath'] if stat['exists'] and stat['realPath'] else config['path']
        write_file_maybe_root(target, content)
        after = stat_path(target)
        self.db.update_config_file_mtime(config['id'], after['mtimeMs'])
        updated = self.db.get_config(cid)
        if not updated:
            raise KeyError(f'Config not found: {cid}')
        return updated

    def files_check(self) -> list[dict[str, Any]]:
        changes = []
        for config in self.db.list_configs():
            st = stat_path(config['path'])
            if config['fileMtime'] is None:
                continue
            if not st['exists'] or st['mtimeMs'] is None:
                changes.append({'id': config['id'], 'path': config['path'], 'changed': True})
                continue
            if abs(st['mtimeMs'] - float(config['fileMtime'])) > 1:
                changes.append({'id': config['id'], 'path': config['path'], 'changed': True})
        return changes

    def _create_backup(self, config_id: str | None, source_path: str, reason: str, source_bytes: bytes) -> dict[str, Any]:
        BACKUP_DIR.mkdir(parents=True, exist_ok=True)
        os.chmod(BACKUP_DIR, 0o700)
        backup_path = BACKUP_DIR / f"{uuid.uuid4()}-{Path(source_path).name}"
        backup_path.write_bytes(source_bytes)
        sha = hashlib.sha256(source_bytes).hexdigest()
        entry = self.db.insert_backup(config_id=config_id, source_path=source_path, backup_path=str(backup_path), reason=reason, created_at=now_iso(), size=len(source_bytes), sha256=sha)
        self.db.prune_backups()
        return entry

    def backups_list(self) -> list[dict[str, Any]]:
        return self.db.list_backups()

    def backups_delete(self, bid: str) -> dict[str, Any]:
        self.db.delete_backup(bid)
        return {'ok': True}

    # workspace
    def workspace_list(self) -> dict[str, Any] | None:
        return self.db.list_workspace()

    def workspace_save(self, panes: list[dict[str, Any]], active_pane_id: str | None, maximized_pane_id: str | None) -> dict[str, Any]:
        return self.db.save_workspace(panes, active_pane_id, maximized_pane_id)

    # presets
    def presets_scan(self) -> list[dict[str, Any]]:
        try:
            from .presets import scan_presets
        except Exception:
            from presets import scan_presets
        return scan_presets()

    # theme (read-only Ryoku palette observer)
    def theme_ryoku(self) -> dict[str, Any] | None:
        if not RYOKU_COLORS.exists():
            return None
        try:
            palette = json.loads(RYOKU_COLORS.read_text('utf-8', errors='replace'))
        except Exception:
            return None
        def hexv(v: Any) -> str | None:
            return v if isinstance(v, str) and len(v) == 7 and v.startswith('#') else None
        background = hexv(palette.get('background')) or hexv(palette.get('surface'))
        if not background:
            return None
        r = int(background[1:3], 16) / 255
        g = int(background[3:5], 16) / 255
        b = int(background[5:7], 16) / 255
        def lin(c: float) -> float:
            return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
        lum = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
        mode = 'dark' if lum < 0.35 else 'light'
        return {
            'mode': mode,
            'accent': hexv(palette.get('primary')) or hexv(palette.get('color2')) or '#f3bd6e',
            'background': background,
            'foreground': hexv(palette.get('foreground')) or ('#ede1d4' if mode == 'dark' else '#18130b'),
        }
