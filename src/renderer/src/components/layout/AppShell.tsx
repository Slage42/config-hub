import { useEffect, useState } from 'react'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { SettingsDialog } from '../settings/SettingsDialog'
import { ConfigEditor } from '../editor/ConfigEditor'
import { TerminalPane } from '../terminal/TerminalPane'
import { WorkspaceView } from '../workspace/WorkspaceView'
import { useGroupsStore } from '../../stores/groups-store'
import { useConfigsStore } from '../../stores/configs-store'
import { useSettingsStore } from '../../stores/settings-store'
import { useWorkspaceStore } from '../../stores/workspace-store'
import { checkExternalChanges, createTerminal, fetchRyokuTheme, killTerminal } from '../../lib/api'
import { useT } from '../../lib/i18n'
import { applyRyokuTheme, applyTheme } from '../../lib/theme'
import type { ExternalChange } from '../../../../shared/types'

interface TerminalState {
  id: string
  command: string
  args: string[]
}

export function AppShell() {
  const loadGroups = useGroupsStore((s) => s.load)
  const loadConfigs = useConfigsStore((s) => s.load)
  const configs = useConfigsStore((s) => s.configs)
  const loadSettings = useSettingsStore((s) => s.load)
  const terminalEditor = useSettingsStore((s) => s.values.terminalEditor) ?? 'vim'
  const theme = useSettingsStore((s) => s.values.theme) ?? 'light'
  const editorOpacity = useSettingsStore((s) => s.values.editorOpacity) ?? '1'
  const editorFont = useSettingsStore((s) => s.values.editorFont) ?? 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'
  const t = useT()
  const workspace = useWorkspaceStore((s) => s.workspace)
  const loadWorkspace = useWorkspaceStore((s) => s.load)
  const restoreTerminals = useWorkspaceStore((s) => s.restoreTerminals)
  const openInWorkspace = useWorkspaceStore((s) => s.addPane)

  const [settingsOpen, setSettingsOpen] = useState(false)
  const [editorConfigId, setEditorConfigId] = useState<string | null>(null)
  const [terminal, setTerminal] = useState<TerminalState | null>(null)
  const [externalChanges, setExternalChanges] = useState<ExternalChange[]>([])
  const [banner, setBanner] = useState<string | null>(null)

  useEffect(() => {
    void loadGroups()
    void loadConfigs()
    void loadSettings()
    void loadWorkspace()
  }, [loadGroups, loadConfigs, loadSettings, loadWorkspace])

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  useEffect(() => {
    const root = document.documentElement
    const opacity = Math.max(0.3, Math.min(1, parseFloat(editorOpacity) || 1))
    root.style.setProperty('--editor-surface-opacity', String(opacity))
    root.style.setProperty('--editor-font', editorFont)
  }, [editorOpacity, editorFont])

  // "Follow Ryoku" reads the palette owned by the Ryoku shell daemon (read-only)
  // and reapplies it when the wallpaper-derived theme changes.
  useEffect(() => {
    if (theme !== 'ryoku') return
    let cancelled = false
    const apply = async (): Promise<void> => {
      try {
        const info = await fetchRyokuTheme()
        if (info && !cancelled) applyRyokuTheme(info)
      } catch {
        // Keep the previous palette if the daemon is not available.
      }
    }
    void apply()
    const timer = window.setInterval(() => void apply(), 5000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [theme])

  useEffect(() => {
    let cancelled = false
    checkExternalChanges()
      .then((changes) => {
        if (!cancelled) setExternalChanges(changes)
      })
      .catch(() => {
        // External change check is best-effort.
      })
    return () => {
      cancelled = true
    }
  }, [])

  const openEditor = (configId: string): void => {
    if (terminal) void killTerminal(terminal.id)
    setTerminal(null)
    setBanner(null)
    setEditorConfigId(configId)
  }

  const closeEditor = (): void => {
    setEditorConfigId(null)
    void restoreTerminals()
  }

  const openTerminal = async (path: string, command: string): Promise<void> => {
    const id = `standalone:${path}`
    setEditorConfigId(null)
    if (terminal && terminal.id !== id) void killTerminal(terminal.id)
    setBanner(null)
    // Native GTK mode has no embedded PTY; launch the editor in an external terminal.
    if ((window as unknown as { __configHubNative?: boolean }).__configHubNative) {
      try {
        await createTerminal({ id, command, args: [path] })
      } catch (e) {
        setBanner(t('cannotStart', command, e instanceof Error ? e.message : String(e)))
      }
      return
    }
    // Render the pane first so it subscribes to PTY data before the process starts.
    setTerminal({ id, command, args: [path] })
    try {
      await createTerminal({ id, command, args: [path] })
    } catch (e) {
      setTerminal(null)
      setBanner(t('cannotStart', command, e instanceof Error ? e.message : String(e)))
    }
  }

  const editingConfig = configs.find((c) => c.id === editorConfigId) ?? null
  const hasWorkspace = Boolean(workspace && workspace.panes.length > 0)

  const isNative = Boolean((window as unknown as { __configHubNative?: boolean }).__configHubNative)

  return (
    <div className={`flex h-screen w-screen overflow-hidden text-slate-900 dark:text-slate-100 ${isNative ? 'bg-transparent' : 'bg-slate-100 dark:bg-slate-950'}`}>
      <Sidebar
        onOpenEditor={openEditor}
        onOpenTerminal={(path) => void openTerminal(path, terminalEditor)}
        onOpenInWorkspace={(configId) => void openInWorkspace(configId)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenSettings={() => setSettingsOpen(true)} />
        <main className={`min-h-0 flex-1 overflow-hidden p-4 ${isNative ? 'bg-transparent' : ''}`}>
          {externalChanges.length > 0 ? (
            <div className="mb-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
              {t('externalChanges', externalChanges.length)}
            </div>
          ) : null}
          {banner ? (
            <div className="mb-3 flex items-center justify-between rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-700 dark:bg-red-950 dark:text-red-200">
              <span>{banner}</span>
              <button type="button" onClick={() => setBanner(null)} className="ml-2 font-semibold">✕</button>
            </div>
          ) : null}

          {editingConfig ? (
            <ConfigEditor
              config={editingConfig}
              onClose={closeEditor}
              onOpenTerminal={(path) => void openTerminal(path, terminalEditor)}
            />
          ) : terminal ? (
            <div className="flex h-full min-h-0 flex-col">
              <div className="mb-2 flex shrink-0 items-center justify-between">
                <span className="truncate text-sm text-slate-500 dark:text-slate-400">
                  {t('terminalEditorLabel', terminal.command, terminal.id.replace(/^standalone:/, ''))}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void killTerminal(terminal.id)
                    setTerminal(null)
                    void restoreTerminals()
                  }}
                  className="rounded-md border border-slate-300 px-2 py-1 text-xs text-red-500 dark:border-slate-700"
                >
                  {t('closeTerminal')}
                </button>
              </div>
              <TerminalPane id={terminal.id} />
            </div>
          ) : hasWorkspace ? (
            <WorkspaceView onOpenEditor={openEditor} />
          ) : (
            <div className="mx-auto w-full max-w-4xl pt-10">
              <h2 className="text-lg font-semibold">{t('welcome')}</h2>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{t('welcomeHint')}</p>
              <ul className="mt-4 space-y-1 text-sm text-slate-500 dark:text-slate-400">
                <li>{t('hintScan')}</li>
                <li>{t('hintGroup')}</li>
                <li>{t('hintWorkspace')}</li>
                <li>{t('hintTerminal')}</li>
              </ul>
            </div>
          )}
        </main>
      </div>
      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  )
}
