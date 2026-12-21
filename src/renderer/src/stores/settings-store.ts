import { create } from 'zustand'
import { fetchSettings, saveSetting } from '../lib/api'
import type { SettingsValues, ThemeMode } from '../../../shared/types'

interface SettingsState {
  values: SettingsValues
  loading: boolean
  error: string | null
  load: () => Promise<void>
  setValue: (key: string, value: string) => Promise<void>
}

const DEFAULTS: SettingsValues = {
  language: 'en',
  theme: 'light',
  editorMode: 'terminal',
  terminalEditor: 'vim',
  backupRetention: '10',
  editorOpacity: '1',
  editorFont: 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace',
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  values: { ...DEFAULTS },
  loading: false,
  error: null,
  load: async () => {
    set({ loading: true, error: null })
    try {
      const values = await fetchSettings()
      set({ values: { ...DEFAULTS, ...values } })
    } catch (e) {
      set({ error: e instanceof Error ? e.message : String(e) })
    } finally {
      set({ loading: false })
    }
  },
  setValue: async (key, value) => {
    const res = await saveSetting(key, value)
    if (res.ok) {
      set((s) => ({ values: { ...s.values, [key]: value } }))
    }
  },
}))
