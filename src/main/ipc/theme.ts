import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/ipc'
import { readRyokuTheme } from '../services/ryoku-theme'

export function registerThemeHandlers(): void {
  ipcMain.handle(IPC_CHANNELS.THEME_RYOKU, async () => readRyokuTheme())
}
