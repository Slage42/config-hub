import { create } from 'zustand'
import {
  createConfig,
  deleteConfig,
  fetchConfigs,
  moveConfig,
  saveConfig,
  updateConfig,
} from '../lib/api'
import type { ConfigEntry } from '../../../shared/types'

interface ConfigsState {
  configs: ConfigEntry[]
  loading: boolean
  error: string | null
  load: () => Promise<void>
  add: (input: { title: string; path: string; groupId: string | null }) => Promise<ConfigEntry | null>
  rename: (id: string, title: string) => Promise<void>
  remove: (id: string) => Promise<void>
  move: (id: string, overId: string) => Promise<void>
  save: (id: string, content: string) => Promise<ConfigEntry>
}

export const useConfigsStore = create<ConfigsState>((set, get) => ({
  configs: [],
  loading: false,
  error: null,
  load: async () => {
    set({ loading: true, error: null })
    try {
      const configs = await fetchConfigs()
      set({ configs })
    } catch (e) {
      set({ error: e instanceof Error ? e.message : String(e) })
    } finally {
      set({ loading: false })
    }
  },
  add: async (input) => {
    const config = await createConfig(input)
    await get().load()
    return config
  },
  rename: async (id, title) => {
    await updateConfig(id, title)
    await get().load()
  },
  remove: async (id) => {
    await deleteConfig(id)
    await get().load()
  },
  move: async (id, overId) => {
    await moveConfig(id, overId)
    await get().load()
  },
  save: async (id, content) => {
    const config = await saveConfig(id, content)
    await get().load()
    return config
  },
}))
