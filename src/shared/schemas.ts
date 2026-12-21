import { z } from 'zod'
import type { ConfigEntry, Group, Workspace, WorkspacePane } from './types'

export const EditorModeSchema = z.enum(['inherit', 'internal', 'terminal'])

export const GroupResponseSchema = z.object({
  id: z.string(),
  title: z.string(),
  systemKey: z.string().nullable(),
  icon: z.string().nullable(),
  sortOrder: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const GroupsListResponseSchema = z.array(GroupResponseSchema)

export const ConfigResponseSchema = z.object({
  id: z.string(),
  groupId: z.string().nullable(),
  title: z.string(),
  path: z.string(),
  sortOrder: z.number(),
  editorMode: EditorModeSchema,
  terminalEditor: z.string().nullable(),
  lastOpenedAt: z.string().nullable(),
  fileMtime: z.number().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const ConfigsListResponseSchema = z.array(ConfigResponseSchema)

export const ConfigCreateRequestSchema = z.object({
  title: z.string().min(1),
  path: z.string().min(1),
  groupId: z.string().nullable(),
  editorMode: EditorModeSchema.optional(),
  terminalEditor: z.string().nullable().optional(),
})

export const ConfigUpdateRequestSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
})

export const GroupUpdateRequestSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
})

export const GroupDeleteRequestSchema = z.object({
  id: z.string(),
})

export const ConfigDeleteRequestSchema = z.object({
  id: z.string(),
})

export const GroupMoveRequestSchema = z.object({
  id: z.string(),
  overId: z.string(),
})

export const ConfigMoveRequestSchema = z.object({
  id: z.string(),
  overId: z.string(),
})

export const FileSaveRequestSchema = z.object({
  id: z.string(),
  content: z.string(),
})

export const BackupDeleteRequestSchema = z.object({
  id: z.string(),
})

export const FileReadRequestSchema = z.object({
  id: z.string(),
})

export const BackupResponseSchema = z.object({
  id: z.string(),
  configId: z.string().nullable(),
  sourcePath: z.string(),
  backupPath: z.string(),
  reason: z.string(),
  createdAt: z.string(),
  size: z.number(),
  sha256: z.string(),
})

export const BackupsListResponseSchema = z.array(BackupResponseSchema)

export const SettingsGetResponseSchema = z.object({
  values: z.record(z.string(), z.string()),
})

export const SettingsSetRequestSchema = z.object({
  key: z.string(),
  value: z.string(),
})

export const WorkspacePaneSchema = z.object({
  paneId: z.string(),
  configId: z.string(),
  mode: z.enum(['terminal', 'internal']),
  editor: z.string().optional(),
})

export const WorkspaceSaveRequestSchema = z.object({
  panes: z.array(WorkspacePaneSchema),
  activePaneId: z.string().nullable().optional(),
  maximizedPaneId: z.string().nullable().optional(),
})

export const WorkspaceResponseSchema = z.object({
  id: z.string(),
  panes: z.array(WorkspacePaneSchema),
  activePaneId: z.string().nullable(),
  maximizedPaneId: z.string().nullable(),
  updatedAt: z.string(),
})

export const WorkspaceListResponseSchema = z.array(WorkspaceResponseSchema)
