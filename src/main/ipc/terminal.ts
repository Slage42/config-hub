import { ipcMain } from 'electron'
import { BrowserWindow } from 'electron'
import { IPC_CHANNELS } from '../../shared/ipc'
import { ALLOWED_EDITORS } from '../services/terminal-allowlist'
import {
  createPty,
  killPty,
  resizePty,
  writeToPty,
} from '../services/pty-service'

export function registerTerminalHandlers() {
  ipcMain.handle(IPC_CHANNELS.TERMINALS_CREATE, async (_event, input: {
    id: string
    command: string
    args: string[]
    cwd?: string
  }) => {
    if (!ALLOWED_EDITORS.includes(input.command)) {
      throw new Error(`Unsupported editor command: ${input.command}`)
    }
    const win = BrowserWindow.fromWebContents(_event.sender)
    createPty(
      input.id,
      input.command,
      input.args,
      input.cwd,
      (id, data) => {
        if (win) {
          win.webContents.send(IPC_CHANNELS.PT_DATA, { id, data })
        }
      },
    )
    return { ok: true }
  })

  ipcMain.handle(IPC_CHANNELS.TERMINALS_WRITE, async (_event, input: { id: string; data: string }) => {
    writeToPty(input.id, input.data)
  })

  ipcMain.handle(IPC_CHANNELS.TERMINALS_RESIZE, async (_event, input: { id: string; cols: number; rows: number }) => {
    resizePty(input.id, input.cols, input.rows)
  })

  ipcMain.handle(IPC_CHANNELS.TERMINALS_KILL, async (_event, input: { id: string }) => {
    killPty(input.id)
  })
}
