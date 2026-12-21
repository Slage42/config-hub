import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/ipc'
import { FileReadRequestSchema, FileSaveRequestSchema } from '../../shared/schemas'
import { readConfigFile, saveConfigById } from '../services/file'
import { detectExternalChanges } from '../services/change-detection'
import { getConfigById } from '../db/repositories/configs.repo'

export function registerFileHandlers() {
  ipcMain.handle(IPC_CHANNELS.FILES_SAVE, async (_event, input: unknown) => {
    const parsed = FileSaveRequestSchema.parse(input)
    return saveConfigById(parsed.id, parsed.content)
  })

  ipcMain.handle(IPC_CHANNELS.FILES_CHECK, async () => {
    return detectExternalChanges()
  })

  ipcMain.handle(IPC_CHANNELS.FILES_READ, async (_event, input: unknown) => {
    const parsed = FileReadRequestSchema.parse(input)
    const config = getConfigById(parsed.id)
    if (!config) {
      throw new Error(`Config not found: ${parsed.id}`)
    }
    const content = await readConfigFile(config.path)
    if (content === null) {
      return null
    }
    return { path: config.path, content }
  })
}
