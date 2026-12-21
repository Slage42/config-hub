import type { ConfigEntry, EditorMode } from '../../../shared/types'
import { randomUUID } from 'node:crypto'
import { getDb } from '../connection'

interface ConfigRow {
  id: string
  group_id: string | null
  title: string
  path: string
  sort_order: number
  editor_mode: EditorMode
  terminal_editor: string | null
  last_opened_at: string | null
  file_mtime: number | null
  created_at: string
  updated_at: string
}

function toConfig(row: ConfigRow): ConfigEntry {
  return {
    id: row.id,
    groupId: row.group_id,
    title: row.title,
    path: row.path,
    sortOrder: row.sort_order,
    editorMode: row.editor_mode,
    terminalEditor: row.terminal_editor,
    lastOpenedAt: row.last_opened_at,
    fileMtime: row.file_mtime,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

const SELECT_SQL =
  'SELECT id, group_id, title, path, sort_order, editor_mode, terminal_editor, last_opened_at, file_mtime, created_at, updated_at FROM configs'

export function listConfigs(): ConfigEntry[] {
  const rows = getDb()
    .prepare(`${SELECT_SQL} ORDER BY sort_order ASC, created_at ASC`)
    .all() as ConfigRow[]

  return rows.map(toConfig)
}

export function getConfigById(id: string): ConfigEntry | undefined {
  const row = getDb()
    .prepare(`${SELECT_SQL} WHERE id = ?`)
    .get(id) as ConfigRow | undefined
  return row ? toConfig(row) : undefined
}

export function createConfig(input: {
  title: string
  path: string
  groupId: string | null
  editorMode?: EditorMode
  terminalEditor?: string | null
}): ConfigEntry {
  const now = new Date().toISOString()
  const id = randomUUID()
  getDb()
    .prepare(
      'INSERT INTO configs (id, group_id, title, path, sort_order, editor_mode, terminal_editor, last_opened_at, file_mtime, created_at, updated_at) VALUES (?, ?, ?, ?, 0, ?, ?, NULL, NULL, ?, ?)',
    )
    .run(id, input.groupId, input.title, input.path, input.editorMode ?? 'inherit', input.terminalEditor ?? null, now, now)

  const created = getDb()
    .prepare(`${SELECT_SQL} WHERE id = ?`)
    .get(id) as ConfigRow | undefined

  if (!created) {
    throw new Error(`Failed to create config: ${input.path}`)
  }

  return toConfig(created)
}

export function updateConfigTitle(id: string, title: string): void {
  getDb()
    .prepare('UPDATE configs SET title = ?, updated_at = ? WHERE id = ?')
    .run(title, new Date().toISOString(), id)
}

export function updateConfigFileMtime(id: string, fileMtime: number | null): void {
  getDb()
    .prepare('UPDATE configs SET file_mtime = ?, updated_at = ? WHERE id = ?')
    .run(fileMtime, new Date().toISOString(), id)
}

export function deleteConfig(id: string): void {
  getDb().prepare('DELETE FROM configs WHERE id = ?').run(id)
}

export function moveConfig(id: string, overId: string): void {
  const rows = getDb()
    .prepare('SELECT id FROM configs ORDER BY sort_order ASC, created_at ASC')
    .all() as Array<{ id: string }>
  const ids = rows.map((r) => r.id)

  const without = ids.filter((x) => x !== id)
  const overIdx = without.findIndex((x) => x === overId)
  if (overIdx === -1) {
    without.push(id)
  } else {
    without.splice(overIdx + 1, 0, id)
  }

  const update = getDb().prepare('UPDATE configs SET sort_order = ? WHERE id = ?')
  without.forEach((cid, idx) => update.run(idx, cid))
}
