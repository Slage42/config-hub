import type {
  BackupEntry,
  ConfigEntry,
  ExternalChange,
  Group,
  PresetCandidate,
  RyokuThemeInfo,
  SettingsValues,
  Workspace,
  WorkspacePane,
} from '../../../shared/types'

type Invoke = (channel: string, payload?: unknown) => Promise<unknown>

declare global {
  interface Window {
    __configHubNative?: boolean
    __configHubInvoke?: (channel: string, payload?: unknown) => Promise<unknown>
  }
}

const invoke: Invoke = (channel, payload) => {
  if (window.__configHubNative && window.__configHubInvoke) {
    return window.__configHubInvoke(channel, payload)
  }
  // Electron fallback
  const api = (window as unknown as { api: Record<string, unknown> }).api as any
  // Map channel names to the existing electron preload structure for backward compat.
  const map: Record<string, () => Promise<unknown>> = {
    'groups:list': () => api.groups.list(),
    'groups:create': () => api.groups.create(payload),
    'groups:update': () => api.groups.update(payload),
    'groups:delete': () => api.groups.delete(payload),
    'groups:move': () => api.groups.move(payload),
    'configs:list': () => api.configs.list(),
    'configs:create': () => api.configs.create(payload),
    'configs:update': () => api.configs.update(payload),
    'configs:delete': () => api.configs.delete(payload),
    'configs:move': () => api.configs.move(payload),
    'settings:get': () => api.settings.get(),
    'settings:set': () => api.settings.set(payload),
    'theme:ryoku': () => api.theme.ryoku(),
    'presets:scan': () => api.presets.scan(),
    'files:save': () => api.files.save(payload),
    'files:check': () => api.files.check(),
    'files:read': () => api.files.read(payload),
    'backups:list': () => api.backups.list(),
    'backups:delete': () => api.backups.delete(payload),
    'terminals:create': () => api.terminals.create(payload),
    'terminals:write': () => api.terminals.write(payload),
    'terminals:resize': () => api.terminals.resize(payload),
    'terminals:kill': () => api.terminals.kill(payload),
    'workspace:list': () => api.workspace.list(),
    'workspace:save': () => api.workspace.save(payload),
  }
  const fn = map[channel]
  if (!fn) throw new Error(`Unknown channel: ${channel}`)
  return fn()
}

export async function fetchGroups(): Promise<Group[]> {
  return invoke('groups:list') as Promise<Group[]>
}

export async function createGroup(title: string): Promise<Group> {
  return invoke('groups:create', { title }) as Promise<Group>
}

export async function updateGroup(id: string, title: string): Promise<{ ok: boolean }> {
  return invoke('groups:update', { id, title }) as Promise<{ ok: boolean }>
}

export async function deleteGroup(id: string): Promise<{ ok: boolean }> {
  return invoke('groups:delete', { id }) as Promise<{ ok: boolean }>
}

export async function moveGroup(id: string, overId: string): Promise<{ ok: boolean }> {
  return invoke('groups:move', { id, overId }) as Promise<{ ok: boolean }>
}

export async function fetchConfigs(): Promise<ConfigEntry[]> {
  return invoke('configs:list') as Promise<ConfigEntry[]>
}

export async function createConfig(input: {
  title: string
  path: string
  groupId: string | null
}): Promise<ConfigEntry> {
  return invoke('configs:create', input) as Promise<ConfigEntry>
}

export async function updateConfig(id: string, title: string): Promise<{ ok: boolean }> {
  return invoke('configs:update', { id, title }) as Promise<{ ok: boolean }>
}

export async function deleteConfig(id: string): Promise<{ ok: boolean }> {
  return invoke('configs:delete', { id }) as Promise<{ ok: boolean }>
}

export async function moveConfig(id: string, overId: string): Promise<{ ok: boolean }> {
  return invoke('configs:move', { id, overId }) as Promise<{ ok: boolean }>
}

export async function saveConfig(id: string, content: string): Promise<ConfigEntry> {
  return invoke('files:save', { id, content }) as Promise<ConfigEntry>
}

export async function fetchRyokuTheme(): Promise<RyokuThemeInfo | null> {
  return invoke('theme:ryoku') as Promise<RyokuThemeInfo | null>
}

export async function checkExternalChanges(): Promise<ExternalChange[]> {
  return invoke('files:check') as Promise<ExternalChange[]>
}

export async function scanPresets(): Promise<PresetCandidate[]> {
  return invoke('presets:scan') as Promise<PresetCandidate[]>
}

export async function readConfig(id: string): Promise<{ path: string; content: string } | null> {
  return invoke('files:read', { id }) as Promise<{ path: string; content: string } | null>
}

export async function listBackups(): Promise<BackupEntry[]> {
  return invoke('backups:list') as Promise<BackupEntry[]>
}

export async function deleteBackup(id: string): Promise<{ ok: boolean }> {
  return invoke('backups:delete', { id }) as Promise<{ ok: boolean }>
}

export async function fetchSettings(): Promise<SettingsValues> {
  const res = (await invoke('settings:get')) as { values: SettingsValues }
  return res.values
}

export async function saveSetting(key: string, value: string): Promise<{ ok: boolean }> {
  return invoke('settings:set', { key, value }) as Promise<{ ok: boolean }>
}

export async function createTerminal(input: {
  id: string
  command: string
  args: string[]
  cwd?: string
}): Promise<{ ok: boolean }> {
  return invoke('terminals:create', input) as Promise<{ ok: boolean }>
}

export async function writeToTerminal(id: string, data: string): Promise<void> {
  await invoke('terminals:write', { id, data })
}

export async function resizeTerminal(id: string, cols: number, rows: number): Promise<void> {
  await invoke('terminals:resize', { id, cols, rows })
}

export async function killTerminal(id: string): Promise<void> {
  await invoke('terminals:kill', { id })
}

export function onTerminalData(
  handler: (payload: { id: string; data: string }) => void,
): () => void {
  // Native mode has no PTY stream; Electron provides it.
  const api = (window as unknown as { api?: { terminals?: { onData?: (cb: typeof handler) => () => void } } }).api
  if (!window.__configHubNative && api?.terminals?.onData) {
    return api.terminals.onData(handler)
  }
  return () => {}
}

export async function fetchWorkspace(): Promise<Workspace | null> {
  return invoke('workspace:list') as Promise<Workspace | null>
}

export async function saveWorkspace(input: {
  panes: WorkspacePane[]
  activePaneId: string | null
  maximizedPaneId: string | null
}): Promise<Workspace> {
  return invoke('workspace:save', input) as Promise<Workspace>
}
