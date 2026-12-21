import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/ipc'
import { scanPresets } from '../presets/index'

export function registerPresetHandlers() {
  ipcMain.handle(IPC_CHANNELS.PRESETS_SCAN, async () => {
    return scanPresets()
  })
}
