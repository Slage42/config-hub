import Database from 'better-sqlite3'
import path from 'node:path'
import { app } from 'electron'

type SqliteDatabase = InstanceType<typeof Database>

let dbInstance: SqliteDatabase | null = null

function createDb(): SqliteDatabase {
  const db = new Database(path.join(app.getPath('userData'), 'app.db'))

  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  const initialMigration = `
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

PRAGMA user_version = 2;
`

  db.exec(initialMigration)

  // Легаси-БД (созданная до шага 5): добавляем недостающие колонки.
  const columns = db
    .prepare('PRAGMA table_info(configs)')
    .all() as Array<{ name: string }>
  if (!columns.some((c) => c.name === 'editor_mode')) {
    db.exec("ALTER TABLE configs ADD COLUMN editor_mode TEXT NOT NULL DEFAULT 'inherit'")
  }
  if (!columns.some((c) => c.name === 'terminal_editor')) {
    db.exec('ALTER TABLE configs ADD COLUMN terminal_editor TEXT')
  }
  if (!columns.some((c) => c.name === 'last_opened_at')) {
    db.exec('ALTER TABLE configs ADD COLUMN last_opened_at TEXT')
  }
  if (!columns.some((c) => c.name === 'file_mtime')) {
    db.exec('ALTER TABLE configs ADD COLUMN file_mtime INTEGER')
  }

  return db
}

export function getDb(): SqliteDatabase {
  if (!dbInstance) {
    dbInstance = createDb()
  }
  return dbInstance
}
