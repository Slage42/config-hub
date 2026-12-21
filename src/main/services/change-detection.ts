import { statPath } from './file'
import { listConfigs } from '../db/repositories/configs.repo'
import type { ExternalChange } from '../../shared/types'

export async function detectExternalChanges(): Promise<ExternalChange[]> {
  const configs = listConfigs()
  const changes: ExternalChange[] = []

  for (const config of configs) {
    // Без базовой точки (file_mtime = null) внешние изменения не определяем.
    if (config.fileMtime === null) {
      continue
    }

    const stat = await statPath(config.path)
    let changed = false
    if (!stat.exists) {
      changed = true
    } else if (stat.mtimeMs !== null && stat.mtimeMs !== config.fileMtime) {
      changed = true
    }

    if (changed) {
      changes.push({ id: config.id, path: config.path, changed: true })
    }
  }

  return changes
}
