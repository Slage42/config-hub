import { createHash, randomUUID } from 'node:crypto'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { app } from 'electron'
import { getDb } from '../db/connection'
import {
  insertBackup,
  listBackups as listBackupsFromRepo,
  deleteBackup as deleteBackupFromRepo,
} from '../db/repositories/backups.repo'
import type { BackupEntry } from '../../shared/types'

export const backupDir = path.join(app.getPath('userData'), 'backups')

export async function createBackup(input: {
  configId?: string | null
  sourcePath: string
  reason: string
  /** Pre-read content, used for root-owned files unreadable by the app user. */
  sourceContent?: Buffer
}): Promise<BackupEntry> {
  await fs.mkdir(backupDir, { recursive: true })
  await fs.chmod(backupDir, 0o700)

  const data = input.sourceContent ?? (await fs.readFile(input.sourcePath))
  const base = path.basename(input.sourcePath)
  const backupPath = path.join(backupDir, `${randomUUID()}-${base}`)
  await fs.writeFile(backupPath, data)

  const sha256 = createHash('sha256').update(data).digest('hex')
  const entry = insertBackup({
    configId: input.configId ?? null,
    sourcePath: input.sourcePath,
    backupPath,
    reason: input.reason,
    createdAt: new Date().toISOString(),
    size: data.length,
    sha256,
  })

  await pruneBackups()
  return entry
}

export async function listBackups(): Promise<BackupEntry[]> {
  return listBackupsFromRepo()
}

export async function deleteBackup(id: string): Promise<void> {
  deleteBackupFromRepo(id)
}

export async function pruneBackups(): Promise<void> {
  const row = getDb()
    .prepare('SELECT value FROM settings WHERE key = ?')
    .get('backupRetention') as { value: string } | undefined
  const retention = row ? parseInt(row.value, 10) : 10
  if (!Number.isFinite(retention) || retention < 0) {
    return
  }

  const all = listBackupsFromRepo()
  if (all.length <= retention) {
    return
  }
  for (let i = all.length - 1; i >= retention; i--) {
    deleteBackupFromRepo(all[i].id)
  }
}
