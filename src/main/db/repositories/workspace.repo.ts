import type { Workspace } from '../../../shared/types'
import { getDb } from '../connection'

interface WorkspaceRow {
  id: string
  panes_json: string
  active_pane_id: string | null
  maximized_pane_id: string | null
  updated_at: string
}

function rowToWorkspace(row: WorkspaceRow): Workspace {
  return {
    id: row.id,
    panes: JSON.parse(row.panes_json) as Workspace['panes'],
    activePaneId: row.active_pane_id,
    maximizedPaneId: row.maximized_pane_id,
    updatedAt: row.updated_at,
  }
}

export function getWorkspace(): Workspace | null {
  const row = getDb()
    .prepare('SELECT id, panes_json, active_pane_id, maximized_pane_id, updated_at FROM workspaces WHERE id = ?')
    .get('main') as WorkspaceRow | undefined
  return row ? rowToWorkspace(row) : null
}

export function saveWorkspace(input: {
  panes: Workspace['panes']
  activePaneId: string | null
  maximizedPaneId: string | null
}): Workspace {
  const now = new Date().toISOString()
  const panesJson = JSON.stringify(input.panes)
  getDb()
    .prepare(
      'INSERT INTO workspaces (id, panes_json, active_pane_id, maximized_pane_id, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET panes_json = excluded.panes_json, active_pane_id = excluded.active_pane_id, maximized_pane_id = excluded.maximized_pane_id, updated_at = excluded.updated_at',
    )
    .run('main', panesJson, input.activePaneId, input.maximizedPaneId, now)

  const row = getDb()
    .prepare('SELECT id, panes_json, active_pane_id, maximized_pane_id, updated_at FROM workspaces WHERE id = ?')
    .get('main') as WorkspaceRow
  return rowToWorkspace(row)
}
