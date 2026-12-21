import type {
  BackupEntry,
  ConfigEntry,
  EditorMode,
  ExternalChange,
  Group,
  RyokuThemeInfo,
  SettingsValues,
  Workspace,
  WorkspacePane,
} from '../../../shared/types'

export interface GroupsApi {
  list: () => Promise<Group[]>
  create: (input: { title: string }) => Promise<Group>
  update: (input: { id: string; title: string }) => Promise<{ ok: boolean }>
  delete: (input: { id: string }) => Promise<{ ok: boolean }>
  move: (input: { id: string; overId: string }) => Promise<{ ok: boolean }>
}

export interface ConfigsApi {
  list: () => Promise<ConfigEntry[]>
  create: (input: {
    title: string
    path: string
    groupId: string | null
    editorMode?: EditorMode
    terminalEditor?: string | null
  }) => Promise<ConfigEntry>
  update: (input: { id: string; title: string }) => Promise<{ ok: boolean }>
  delete: (input: { id: string }) => Promise<{ ok: boolean }>
  move: (input: { id: string; overId: string }) => Promise<{ ok: boolean }>
}

export interface SettingsApi {
  get: () => Promise<{ values: SettingsValues }>
  set: (input: { key: string; value: string }) => Promise<{ ok: boolean }>
}

export interface PresetsApi {
  scan: () => Promise<import('../../../shared/types').PresetCandidate[]>
}

export interface ThemeApi {
  ryoku: () => Promise<RyokuThemeInfo | null>
}

export interface FilesApi {
  save: (input: { id: string; content: string }) => Promise<ConfigEntry>
  check: () => Promise<ExternalChange[]>
  read: (input: { id: string }) => Promise<{ path: string; content: string } | null>
}

export interface BackupsApi {
  list: () => Promise<BackupEntry[]>
  delete: (input: { id: string }) => Promise<{ ok: boolean }>
}

export interface TerminalsApi {
  create: (input: { id: string; command: string; args: string[]; cwd?: string }) => Promise<{ ok: boolean }>
  write: (input: { id: string; data: string }) => Promise<void>
  resize: (input: { id: string; cols: number; rows: number }) => Promise<void>
  kill: (input: { id: string }) => Promise<void>
  onData: (cb: (payload: { id: string; data: string }) => void) => () => void
}

export interface WorkspaceApi {
  list: () => Promise<Workspace | null>
  save: (input: {
    panes: WorkspacePane[]
    activePaneId: string | null
    maximizedPaneId: string | null
  }) => Promise<Workspace>
}

export interface ElectronApi {
  groups: GroupsApi
  configs: ConfigsApi
  settings: SettingsApi
  presets: PresetsApi
  theme: ThemeApi
  terminals: TerminalsApi
  files: FilesApi
  backups: BackupsApi
  workspace: WorkspaceApi
}

declare global {
  interface Window {
    api: ElectronApi
  }
}
