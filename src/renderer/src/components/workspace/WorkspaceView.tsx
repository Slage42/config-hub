import { useConfigsStore } from '../../stores/configs-store'
import { useWorkspaceStore } from '../../stores/workspace-store'
import { ConfigEditor } from '../editor/ConfigEditor'
import { useT } from '../../lib/i18n'
import { TerminalPane } from '../terminal/TerminalPane'

interface WorkspaceViewProps {
  onOpenEditor: (configId: string) => void
}

export function WorkspaceView({ onOpenEditor }: WorkspaceViewProps) {
  const t = useT()
  const workspace = useWorkspaceStore((s) => s.workspace)
  const removePane = useWorkspaceStore((s) => s.removePane)
  const setActive = useWorkspaceStore((s) => s.setActive)
  const toggleMaximize = useWorkspaceStore((s) => s.toggleMaximize)
  const setPaneMode = useWorkspaceStore((s) => s.setPaneMode)
  const configs = useConfigsStore((s) => s.configs)

  if (!workspace || workspace.panes.length === 0) {
    return null
  }

  const configById = new Map(configs.map((c) => [c.id, c]))

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex shrink-0 items-center gap-2 text-sm font-medium">
        {t('workspace')}
        <span className="text-xs font-normal text-slate-500">
          {t('panes', workspace.panes.length)}
        </span>
      </div>
      <div className="flex min-h-0 flex-1 gap-2">
        {workspace.panes.map((pane) => {
          const config = configById.get(pane.configId)
          const isActive = workspace.activePaneId === pane.paneId
          const isMaximized = workspace.maximizedPaneId === pane.paneId
          return (
            <div
              key={pane.paneId}
              onClick={() => void setActive(pane.paneId)}
              className={`flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border bg-white dark:border-slate-700 dark:bg-slate-900 ${
                isActive ? 'border-slate-900 dark:border-white' : 'border-slate-200 dark:border-slate-700'
              } ${isMaximized ? 'flex-[2]' : ''}`}
            >
              <div className="flex shrink-0 items-center gap-1 border-b border-slate-200 px-2 py-1 text-xs dark:border-slate-700">
                <span className="truncate font-medium">{config?.title ?? pane.configId}</span>
                <span className="ml-auto flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    title={t('openInMainEditor')}
                    onClick={(e) => {
                      e.stopPropagation()
                      if (config) onOpenEditor(config.id)
                    }}
                    className="rounded px-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    ✎
                  </button>
                  <button
                    type="button"
                    title={pane.mode === 'terminal' ? t('useInAppEditor') : t('useTerminalEditor')}
                    onClick={(e) => {
                      e.stopPropagation()
                      void setPaneMode(pane.paneId, pane.mode === 'terminal' ? 'internal' : 'terminal')
                    }}
                    className="rounded px-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {pane.mode === 'terminal' ? '▤' : '▣'}
                  </button>
                  <button
                    type="button"
                    title={isMaximized ? t('unmaximize') : t('maximize')}
                    onClick={(e) => {
                      e.stopPropagation()
                      void toggleMaximize(pane.paneId)
                    }}
                    className="rounded px-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    {isMaximized ? '▢' : '⤢'}
                  </button>
                  <button
                    type="button"
                    title={t('closePane')}
                    onClick={(e) => {
                      e.stopPropagation()
                      void removePane(pane.paneId)
                    }}
                    className="rounded px-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    ×
                  </button>
                </span>
              </div>
              <div className="min-h-0 flex-1">
                {!config ? (
                  <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
                    {t('configNotFound')}
                  </div>
                ) : pane.mode === 'terminal' ? (
                  <TerminalPane id={pane.paneId} />
                ) : (
                  <ConfigEditor config={config} compact />
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
