export interface Group {
  id: string
  title: string
  systemKey: string | null
  icon: string | null
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export type EditorMode = 'inherit' | 'internal' | 'terminal'

export interface ConfigEntry {
  id: string
  groupId: string | null
  title: string
  path: string
  sortOrder: number
  editorMode: EditorMode
  terminalEditor: string | null
  lastOpenedAt: string | null
  fileMtime: number | null
  createdAt: string
  updatedAt: string
}

export interface BackupEntry {
  id: string
  configId: string | null
  sourcePath: string
  backupPath: string
  reason: string
  createdAt: string
  size: number
  sha256: string
}

export interface ExternalChange {
  id: string
  path: string
  changed: boolean
}

export interface WorkspacePane {
  paneId: string
  configId: string
  mode: 'terminal' | 'internal'
  editor?: string
}

export interface Workspace {
  id: string
  panes: WorkspacePane[]
  activePaneId: string | null
  maximizedPaneId: string | null
  updatedAt: string
}

export interface PresetCandidate {
  presetKey: string
  path: string
  title: string
  groupKey: string | null
  requiresRoot: boolean
}

export type Language = 'en' | 'ru'

export type ThemeName = 'light' | 'dark' | 'nord' | 'amber' | 'ryoku'

/** Kept as an alias for older code that used the two-value theme type. */
export type ThemeMode = ThemeName

export interface RyokuThemeInfo {
  mode: 'light' | 'dark'
  accent: string
  background: string
  foreground: string
}

export interface SettingsValues {
  [key: string]: string
}
