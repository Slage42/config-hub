import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/ipc'
import { getSettings, setSetting } from '../db/repositories/settings.repo'
import { SettingsGetResponseSchema, SettingsSetRequestSchema } from '../../shared/schemas'

export function registerSettingsHandlers() {
  ipcMain.handle(IPC_CHANNELS.SETTINGS_GET, async () => {
    const result = SettingsGetResponseSchema.parse({ values: getSettings() })
    return result
  })

  ipcMain.handle(IPC_CHANNELS.SETTINGS_SET, async (_event, input: { key: string; value: string }) => {
    const parsed = SettingsSetRequestSchema.parse(input)
    setSetting(parsed.key, parsed.value)
    return { ok: true }
  })
}
