import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '../shared/ipc'

contextBridge.exposeInMainWorld('api', {
  groups: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.GROUPS_LIST),
    create: (input: { title: string }) => ipcRenderer.invoke(IPC_CHANNELS.GROUPS_CREATE, input),
    update: (input: { id: string; title: string }) => ipcRenderer.invoke(IPC_CHANNELS.GROUPS_UPDATE, input),
    delete: (input: { id: string }) => ipcRenderer.invoke(IPC_CHANNELS.GROUPS_DELETE, input),
    move: (input: { id: string; overId: string }) => ipcRenderer.invoke(IPC_CHANNELS.GROUPS_MOVE, input),
  },
  configs: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.CONFIGS_LIST),
    create: (input: { title: string; path: string; groupId: string | null }) =>
      ipcRenderer.invoke(IPC_CHANNELS.CONFIGS_CREATE, input),
    update: (input: { id: string; title: string }) => ipcRenderer.invoke(IPC_CHANNELS.CONFIGS_UPDATE, input),
    delete: (input: { id: string }) => ipcRenderer.invoke(IPC_CHANNELS.CONFIGS_DELETE, input),
    move: (input: { id: string; overId: string }) => ipcRenderer.invoke(IPC_CHANNELS.CONFIGS_MOVE, input),
  },
  settings: {
    get: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET),
    set: (input: { key: string; value: string }) => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET, input),
  },
  theme: {
    ryoku: () => ipcRenderer.invoke(IPC_CHANNELS.THEME_RYOKU),
  },
  presets: {
    scan: () => ipcRenderer.invoke(IPC_CHANNELS.PRESETS_SCAN),
  },
  files: {
    save: (input: { id: string; content: string }) => ipcRenderer.invoke(IPC_CHANNELS.FILES_SAVE, input),
    check: () => ipcRenderer.invoke(IPC_CHANNELS.FILES_CHECK),
    read: (input: { id: string }) => ipcRenderer.invoke(IPC_CHANNELS.FILES_READ, input),
  },
  backups: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.BACKUPS_LIST),
    delete: (input: { id: string }) => ipcRenderer.invoke(IPC_CHANNELS.BACKUPS_DELETE, input),
  },
  workspace: {
    list: () => ipcRenderer.invoke(IPC_CHANNELS.WORKSPACE_LIST),
    save: (input: {
      panes: Array<{ paneId: string; configId: string; mode: 'terminal' | 'internal'; editor?: string }>
      activePaneId: string | null
      maximizedPaneId: string | null
    }) => ipcRenderer.invoke(IPC_CHANNELS.WORKSPACE_SAVE, input),
  },
  terminals: {
    create: (input: { id: string; command: string; args: string[]; cwd?: string }) =>
      ipcRenderer.invoke(IPC_CHANNELS.TERMINALS_CREATE, input),
    write: (input: { id: string; data: string }) => ipcRenderer.invoke(IPC_CHANNELS.TERMINALS_WRITE, input),
    resize: (input: { id: string; cols: number; rows: number }) => ipcRenderer.invoke(IPC_CHANNELS.TERMINALS_RESIZE, input),
    kill: (input: { id: string }) => ipcRenderer.invoke(IPC_CHANNELS.TERMINALS_KILL, input),
    onData: (cb: (payload: { id: string; data: string }) => void) => {
      const listener = (_event: unknown, payload: { id: string; data: string }) => cb(payload)
      ipcRenderer.on(IPC_CHANNELS.PT_DATA, listener)
      return () => ipcRenderer.removeListener(IPC_CHANNELS.PT_DATA, listener)
    },
  },
})

export {}
