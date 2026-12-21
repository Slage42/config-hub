import path from 'node:path'
import { promises as fs } from 'node:fs'
import type { ConfigEntry } from '../../shared/types'
import { getConfigById, updateConfigFileMtime } from '../db/repositories/configs.repo'
import { createBackup } from './backup'
import { isSystemPath, readFileAsRoot, writeFileAsRoot } from './privilege'

export interface PathStat {
  exists: boolean
  mtimeMs: number | null
  size: number | null
  mode: number | null
  realPath: string | null
}

export async function statPath(target: string): Promise<PathStat> {
  try {
    const realPath = await fs.realpath(target)
    const st = await fs.stat(realPath)
    return { exists: true, mtimeMs: st.mtimeMs, size: st.size, mode: st.mode, realPath }
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') {
      return { exists: false, mtimeMs: null, size: null, mode: null, realPath: null }
    }
    throw e
  }
}

/** Read a config file, escalating to a privileged read for root-owned system files. */
export async function readConfigFile(target: string): Promise<string | null> {
  const stat = await statPath(target)
  if (!stat.exists || !stat.realPath) {
    return null
  }
  try {
    return await fs.readFile(stat.realPath, 'utf8')
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code
    if (code === 'EACCES' && isSystemPath(stat.realPath)) {
      return readFileAsRoot(stat.realPath)
    }
    throw e
  }
}

export async function atomicWriteFile(target: string, data: string | Buffer): Promise<void> {
  const dir = path.dirname(target)
  const tmp = path.join(dir, `.${path.basename(target)}.${process.pid}.${Date.now()}.tmp`)
  await fs.writeFile(tmp, data)
  try {
    try {
      const st = await fs.stat(target)
      await fs.chmod(tmp, st.mode)
    } catch {
      // Новый файл: сохраняем дефолтную модальность.
    }
    await fs.rename(tmp, target)
  } catch (e) {
    await fs.unlink(tmp).catch(() => {})
    throw e
  }
}

export async function saveConfigById(id: string, content: string): Promise<ConfigEntry> {
  const config = getConfigById(id)
  if (!config) {
    throw new Error(`Config not found: ${id}`)
  }

  const stat = await statPath(config.path)
  const current = await readConfigFile(config.path)
  if (stat.exists && stat.realPath && current !== null) {
    await createBackup({
      configId: config.id,
      sourcePath: stat.realPath,
      reason: 'before-save',
      sourceContent: Buffer.from(current, 'utf8'),
    })
  }
  const target = stat.exists && stat.realPath ? stat.realPath : config.path

  if (isSystemPath(target)) {
    // Системные конфиги (например /etc/default/grub) пишем через pkexec/sudo.
    await writeFileAsRoot(target, content)
  } else {
    await atomicWriteFile(target, content)
  }

  const after = await statPath(target)
  updateConfigFileMtime(config.id, after.mtimeMs)

  const updated = getConfigById(id)
  if (!updated) {
    throw new Error(`Config not found: ${id}`)
  }
  return updated
}
