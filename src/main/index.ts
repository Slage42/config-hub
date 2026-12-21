import { app, BrowserWindow } from 'electron'
import path from 'node:path'
import { registerIpcHandlers } from './ipc'
import { createWindow } from './window'

const isDev = process.env.NODE_ENV === 'development'

function createAppWindow() {
  const win = createWindow()

  if (isDev) {
    win.loadURL('http://localhost:5173')
  } else {
    win.loadFile(path.join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  registerIpcHandlers()
  createAppWindow()
})

app.on('will-quit', () => {
  // Cleanup of sidecar processes happens via app.quit event handlers
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createAppWindow()
  }
})
