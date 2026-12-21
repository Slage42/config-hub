import type { Group } from '../../../shared/types'
import { randomUUID } from 'node:crypto'
import { getDb } from '../connection'

const db = getDb()

interface GroupRow {
  id: string
  title: string
  system_key: string | null
  icon: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

function toGroup(row: GroupRow): Group {
  return {
    id: row.id,
    title: row.title,
    systemKey: row.system_key,
    icon: row.icon,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function listGroups(): Group[] {
  const rows = db
    .prepare(
      'SELECT id, title, system_key, icon, sort_order, created_at, updated_at FROM groups ORDER BY sort_order ASC, created_at ASC',
    )
    .all() as GroupRow[]

  return rows.map(toGroup)
}

export function createGroup(title: string): Group {
  const now = new Date().toISOString()
  const id = randomUUID()

  db.prepare(
    'INSERT INTO groups (id, title, system_key, icon, sort_order, created_at, updated_at) VALUES (?, ?, NULL, NULL, 0, ?, ?)',
  ).run(id, title, now, now)

  const created = db
    .prepare(
      'SELECT id, title, system_key, icon, sort_order, created_at, updated_at FROM groups WHERE id = ?',
    )
    .get(id) as GroupRow | undefined

  if (!created) {
    throw new Error(`Failed to create group: ${title}`)
  }

  return toGroup(created)
}

export function updateGroup(id: string, title: string): void {
  getDb()
    .prepare('UPDATE groups SET title = ?, updated_at = ? WHERE id = ?')
    .run(title, new Date().toISOString(), id)
}

export function deleteGroup(id: string): void {
  const db = getDb()
  db.prepare('DELETE FROM configs WHERE group_id = ?').run(id)
  db.prepare('DELETE FROM groups WHERE id = ?').run(id)
}

export function moveGroup(id: string, overId: string): void {
  const rows = getDb()
    .prepare('SELECT id FROM groups ORDER BY sort_order ASC, created_at ASC')
    .all() as Array<{ id: string }>
  const ids = rows.map((r) => r.id)

  const without = ids.filter((x) => x !== id)
  const overIdx = without.findIndex((x) => x === overId)
  if (overIdx === -1) {
    without.push(id)
  } else {
    without.splice(overIdx + 1, 0, id)
  }

  const update = getDb().prepare('UPDATE groups SET sort_order = ? WHERE id = ?')
  without.forEach((gid, idx) => update.run(idx, gid))
}
