import { create } from 'zustand'
import {
  createTerminal,
  fetchConfigs,
  fetchWorkspace,
  killTerminal,
  saveWorkspace,
} from '../lib/api'
import type { Workspace, WorkspacePane } from '../../../shared/types'

interface WorkspaceState {
  workspace: Workspace | null
  loading: boolean
  error: string | null
  load: () => Promise<void>
  restoreTerminals: () => Promise<void>
  addPane: (configId: string) => Promise<void>
  removePane: (paneId: string) => Promise<void>
  setActive: (paneId: string) => Promise<void>
  toggleMaximize: (paneId: string) => Promise<void>
  setPaneMode: (paneId: string, mode: 'internal' | 'terminal') => Promise<void>
  persist: () => Promise<void>
}

function newPaneId(): string {
  return crypto.randomUUID()
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  workspace: null,
  loading: false,
  error: null,
  load: async () => {
    set({ loading: true, error: null })
    try {
      const workspace = await fetchWorkspace()
      set({ workspace })
      // Persisted terminal panes have no live PTY after a restart.
      await get().restoreTerminals()
    } catch (e) {
      set({ error: e instanceof Error ? e.message : String(e) })
    } finally {
      set({ loading: false })
    }
  },
  restoreTerminals: async () => {
    const ws = get().workspace
    if (!ws) return
    const terminalPanes = ws.panes.filter((p) => p.mode === 'terminal')
    if (terminalPanes.length === 0) return
    const configs = await fetchConfigs()
    for (const pane of terminalPanes) {
      const config = configs.find((c) => c.id === pane.configId)
      if (!config) continue
      try {
        await createTerminal({
          id: pane.paneId,
          command: pane.editor ?? 'vim',
          args: [config.path],
        })
      } catch {
        // A missing editor binary must not break the whole workspace.
      }
    }
  },
  persist: async () => {
    const ws = get().workspace
    if (!ws) return
    await saveWorkspace({
      panes: ws.panes,
      activePaneId: ws.activePaneId,
      maximizedPaneId: ws.maximizedPaneId,
    })
  },
  addPane: async (configId) => {
    const configs = await fetchConfigs()
    const config = configs.find((c) => c.id === configId)
    if (!config) {
      throw new Error(`Config not found: ${configId}`)
    }
    const newPane: WorkspacePane = {
      paneId: newPaneId(),
      configId,
      // The in-app editor works everywhere; terminal mode is opt-in per pane.
      mode: 'internal',
      editor: config.terminalEditor ?? 'vim',
    }
    const ws = get().workspace
    const workspace: Workspace = {
      id: ws?.id ?? 'main',
      panes: [...(ws?.panes ?? []), newPane],
      activePaneId: newPane.paneId,
      maximizedPaneId: null,
      updatedAt: new Date().toISOString(),
    }
    set({ workspace })
    await get().persist()
  },
  removePane: async (paneId) => {
    const ws = get().workspace
    if (!ws) return
    await killTerminal(paneId)
    const workspace: Workspace = {
      ...ws,
      panes: ws.panes.filter((p) => p.paneId !== paneId),
      activePaneId: ws.activePaneId === paneId ? null : ws.activePaneId,
      maximizedPaneId: ws.maximizedPaneId === paneId ? null : ws.maximizedPaneId,
      updatedAt: new Date().toISOString(),
    }
    set({ workspace })
    await get().persist()
  },
  setActive: async (paneId) => {
    const ws = get().workspace
    if (!ws || !ws.panes.some((p) => p.paneId === paneId)) return
    const workspace: Workspace = { ...ws, activePaneId: paneId, updatedAt: new Date().toISOString() }
    set({ workspace })
    await get().persist()
  },
  toggleMaximize: async (paneId) => {
    const ws = get().workspace
    if (!ws) return
    const maximizedPaneId = ws.maximizedPaneId === paneId ? null : paneId
    const workspace: Workspace = { ...ws, maximizedPaneId, updatedAt: new Date().toISOString() }
    set({ workspace })
    await get().persist()
  },
  setPaneMode: async (paneId, mode) => {
    const ws = get().workspace
    const pane = ws?.panes.find((p) => p.paneId === paneId)
    if (!ws || !pane || pane.mode === mode) return
    if (mode === 'terminal') {
      const configs = await fetchConfigs()
      const config = configs.find((c) => c.id === pane.configId)
      if (!config) return
      await createTerminal({
        id: pane.paneId,
        command: pane.editor ?? 'vim',
        args: [config.path],
      })
    } else {
      await killTerminal(pane.paneId)
    }
    const workspace: Workspace = {
      ...ws,
      panes: ws.panes.map((p) => (p.paneId === paneId ? { ...p, mode } : p)),
      updatedAt: new Date().toISOString(),
    }
    set({ workspace })
    await get().persist()
  },
}))
