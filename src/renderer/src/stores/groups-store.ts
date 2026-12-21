import { create } from 'zustand'
import {
  createGroup,
  deleteGroup,
  fetchGroups,
  moveGroup,
  updateGroup,
} from '../lib/api'
import type { Group } from '../../../shared/types'

interface GroupsState {
  groups: Group[]
  loading: boolean
  error: string | null
  load: () => Promise<void>
  addGroup: (title: string) => Promise<Group | null>
  renameGroup: (id: string, title: string) => Promise<void>
  removeGroup: (id: string) => Promise<void>
  moveGroup: (id: string, overId: string) => Promise<void>
}

export const useGroupsStore = create<GroupsState>((set, get) => ({
  groups: [],
  loading: false,
  error: null,
  load: async () => {
    set({ loading: true, error: null })
    try {
      const groups = await fetchGroups()
      set({ groups })
    } catch (e) {
      set({ error: e instanceof Error ? e.message : String(e) })
    } finally {
      set({ loading: false })
    }
  },
  addGroup: async (title) => {
    const group = await createGroup(title)
    await get().load()
    return group
  },
  renameGroup: async (id, title) => {
    await updateGroup(id, title)
    await get().load()
  },
  removeGroup: async (id) => {
    await deleteGroup(id)
    await get().load()
  },
  moveGroup: async (id, overId) => {
    await moveGroup(id, overId)
    await get().load()
  },
}))
