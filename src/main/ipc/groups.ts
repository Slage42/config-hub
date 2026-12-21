import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/ipc'
import {
  GroupDeleteRequestSchema,
  GroupMoveRequestSchema,
  GroupUpdateRequestSchema,
} from '../../shared/schemas'
import {
  createGroup,
  deleteGroup,
  listGroups,
  moveGroup,
  updateGroup,
} from '../db/repositories/groups.repo'

export function registerGroupHandlers() {
  ipcMain.handle(IPC_CHANNELS.GROUPS_LIST, async () => {
    return listGroups()
  })

  ipcMain.handle(IPC_CHANNELS.GROUPS_CREATE, async (_event, input: { title: string }) => {
    const trimmed = input?.title?.trim()
    if (!trimmed) {
      throw new Error('Group title must not be empty')
    }
    const group = createGroup(trimmed)
    return group
  })

  ipcMain.handle(IPC_CHANNELS.GROUPS_UPDATE, async (_event, input: unknown) => {
    const parsed = GroupUpdateRequestSchema.parse(input)
    updateGroup(parsed.id, parsed.title)
    return { ok: true }
  })

  ipcMain.handle(IPC_CHANNELS.GROUPS_DELETE, async (_event, input: unknown) => {
    const parsed = GroupDeleteRequestSchema.parse(input)
    deleteGroup(parsed.id)
    return { ok: true }
  })

  ipcMain.handle(IPC_CHANNELS.GROUPS_MOVE, async (_event, input: unknown) => {
    const parsed = GroupMoveRequestSchema.parse(input)
    moveGroup(parsed.id, parsed.overId)
    return { ok: true }
  })
}
