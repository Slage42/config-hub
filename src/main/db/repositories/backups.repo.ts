import type { BackupEntry } from '../../../shared/types'
import { randomUUID } from 'node:crypto'
import { getDb } from '../connection'

interface BackupRow {
  id: string
  config_id: string | null
  source_path: string
  backup_path: string
  reason: string
  created_at: string
  size: number
  sha256: string
}

function toBackup(row: BackupRow): BackupEntry {
  return {
    id: row.id,
    configId: row.config_id,
    sourcePath: row.source_path,
    backupPath: row.backup_path,
    reason: row.reason,
    createdAt: row.created_at,
    size: row.size,
    sha256: row.sha256,
  }
}

const SELECT_SQL =
  'SELECT id, config_id, source_path, backup_path, reason, created_at, size, sha256 FROM backups'

export function insertBackup(input: {
  id?: string
  configId: string | null
  sourcePath: string
  backupPath: string
  reason: string
  createdAt: string
  size: number
  sha256: string
}): BackupEntry {
  const id = input.id ?? randomUUID()
  getDb()
    .prepare(
      'INSERT INTO backups (id, config_id, source_path, backup_path, reason, created_at, size, sha256) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .run(id, input.configId, input.sourcePath, input.backupPath, input.reason, input.createdAt, input.size, input.sha256)

  const row = getDb()
    .prepare(`${SELECT_SQL} WHERE id = ?`)
    .get(id) as BackupRow | undefined

  if (!row) {
    throw new Error(`Failed to insert backup: ${input.backupPath}`)
  }
  return toBackup(row)
}

export function listBackups(): BackupEntry[] {
  const rows = getDb()
    .prepare(`${SELECT_SQL} ORDER BY created_at ASC, id ASC`)
    .all() as BackupRow[]
  return rows.map(toBackup)
}

export function deleteBackup(id: string): void {
  getDb().prepare('DELETE FROM backups WHERE id = ?').run(id)
}
