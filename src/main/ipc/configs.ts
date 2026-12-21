import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/ipc'
import {
  ConfigCreateRequestSchema,
  ConfigDeleteRequestSchema,
  ConfigMoveRequestSchema,
  ConfigUpdateRequestSchema,
} from '../../shared/schemas'
import {
  createConfig,
  deleteConfig,
  listConfigs,
  moveConfig,
  updateConfigTitle,
} from '../db/repositories/configs.repo'

export function registerConfigHandlers() {
  ipcMain.handle(IPC_CHANNELS.CONFIGS_LIST, async () => {
    return listConfigs()
  })

  ipcMain.handle(IPC_CHANNELS.CONFIGS_CREATE, async (_event, input: unknown) => {
    const parsed = ConfigCreateRequestSchema.parse(input)
    return createConfig(parsed)
  })

  ipcMain.handle(IPC_CHANNELS.CONFIGS_UPDATE, async (_event, input: unknown) => {
    const parsed = ConfigUpdateRequestSchema.parse(input)
    updateConfigTitle(parsed.id, parsed.title)
    return { ok: true }
  })

  ipcMain.handle(IPC_CHANNELS.CONFIGS_DELETE, async (_event, input: unknown) => {
    const parsed = ConfigDeleteRequestSchema.parse(input)
    deleteConfig(parsed.id)
    return { ok: true }
  })

  ipcMain.handle(IPC_CHANNELS.CONFIGS_MOVE, async (_event, input: unknown) => {
    const parsed = ConfigMoveRequestSchema.parse(input)
    moveConfig(parsed.id, parsed.overId)
    return { ok: true }
  })
}
