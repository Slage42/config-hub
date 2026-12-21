"use strict";
const electron = require("electron");
const IPC_CHANNELS = {
  GROUPS_LIST: "groups:list",
  GROUPS_CREATE: "groups:create",
  GROUPS_UPDATE: "groups:update",
  GROUPS_DELETE: "groups:delete",
  GROUPS_MOVE: "groups:move",
  CONFIGS_LIST: "configs:list",
  CONFIGS_CREATE: "configs:create",
  CONFIGS_UPDATE: "configs:update",
  CONFIGS_DELETE: "configs:delete",
  CONFIGS_MOVE: "configs:move",
  SETTINGS_GET: "settings:get",
  SETTINGS_SET: "settings:set",
  THEME_RYOKU: "theme:ryoku",
  PRESETS_SCAN: "presets:scan",
  TERMINALS_CREATE: "terminals:create",
  TERMINALS_WRITE: "terminals:write",
  TERMINALS_RESIZE: "terminals:resize",
  TERMINALS_KILL: "terminals:kill",
  PT_DATA: "pty:data",
  FILES_SAVE: "files:save",
  FILES_CHECK: "files:check",
  FILES_READ: "files:read",
  BACKUPS_LIST: "backups:list",
  BACKUPS_DELETE: "backups:delete",
  WORKSPACE_LIST: "workspace:list",
  WORKSPACE_SAVE: "workspace:save"
};
electron.contextBridge.exposeInMainWorld("api", {
  groups: {
    list: () => electron.ipcRenderer.invoke(IPC_CHANNELS.GROUPS_LIST),
    create: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.GROUPS_CREATE, input),
    update: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.GROUPS_UPDATE, input),
    delete: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.GROUPS_DELETE, input),
    move: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.GROUPS_MOVE, input)
  },
  configs: {
    list: () => electron.ipcRenderer.invoke(IPC_CHANNELS.CONFIGS_LIST),
    create: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.CONFIGS_CREATE, input),
    update: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.CONFIGS_UPDATE, input),
    delete: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.CONFIGS_DELETE, input),
    move: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.CONFIGS_MOVE, input)
  },
  settings: {
    get: () => electron.ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET),
    set: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET, input)
  },
  theme: {
    ryoku: () => electron.ipcRenderer.invoke(IPC_CHANNELS.THEME_RYOKU)
  },
  presets: {
    scan: () => electron.ipcRenderer.invoke(IPC_CHANNELS.PRESETS_SCAN)
  },
  files: {
    save: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.FILES_SAVE, input),
    check: () => electron.ipcRenderer.invoke(IPC_CHANNELS.FILES_CHECK),
    read: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.FILES_READ, input)
  },
  backups: {
    list: () => electron.ipcRenderer.invoke(IPC_CHANNELS.BACKUPS_LIST),
    delete: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.BACKUPS_DELETE, input)
  },
  workspace: {
    list: () => electron.ipcRenderer.invoke(IPC_CHANNELS.WORKSPACE_LIST),
    save: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.WORKSPACE_SAVE, input)
  },
  terminals: {
    create: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.TERMINALS_CREATE, input),
    write: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.TERMINALS_WRITE, input),
    resize: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.TERMINALS_RESIZE, input),
    kill: (input) => electron.ipcRenderer.invoke(IPC_CHANNELS.TERMINALS_KILL, input),
    onData: (cb) => {
      const listener = (_event, payload) => cb(payload);
      electron.ipcRenderer.on(IPC_CHANNELS.PT_DATA, listener);
      return () => electron.ipcRenderer.removeListener(IPC_CHANNELS.PT_DATA, listener);
    }
  }
});
