import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/ipc'
import { WorkspaceSaveRequestSchema } from '../../shared/schemas'
import { getWorkspace, saveWorkspace } from '../db/repositories/workspace.repo'

export function registerWorkspaceHandlers() {
  ipcMain.handle(IPC_CHANNELS.WORKSPACE_LIST, async () => {
    return getWorkspace()
  })

  ipcMain.handle(IPC_CHANNELS.WORKSPACE_SAVE, async (_event, input: unknown) => {
    const parsed = WorkspaceSaveRequestSchema.parse(input)
    return saveWorkspace({
      panes: parsed.panes,
      activePaneId: parsed.activePaneId ?? null,
      maximizedPaneId: parsed.maximizedPaneId ?? null,
    })
  })
}
