import { registerGroupHandlers } from './groups'
import { registerConfigHandlers } from './configs'
import { registerSettingsHandlers } from './settings'
import { registerPresetHandlers } from './presets'
import { registerTerminalHandlers } from './terminal'
import { registerFileHandlers } from './files'
import { registerBackupHandlers } from './backups'
import { registerWorkspaceHandlers } from './workspace'
import { registerThemeHandlers } from './theme'

export function registerIpcHandlers() {
  registerGroupHandlers()
  registerConfigHandlers()
  registerSettingsHandlers()
  registerPresetHandlers()
  registerTerminalHandlers()
  registerFileHandlers()
  registerBackupHandlers()
  registerWorkspaceHandlers()
  registerThemeHandlers()
}
