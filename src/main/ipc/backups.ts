import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/ipc'
import { BackupDeleteRequestSchema } from '../../shared/schemas'
import { deleteBackup, listBackups } from '../services/backup'

export function registerBackupHandlers() {
  ipcMain.handle(IPC_CHANNELS.BACKUPS_LIST, async () => {
    return listBackups()
  })

  ipcMain.handle(IPC_CHANNELS.BACKUPS_DELETE, async (_event, input: unknown) => {
    const parsed = BackupDeleteRequestSchema.parse(input)
    await deleteBackup(parsed.id)
    return { ok: true }
  })
}
