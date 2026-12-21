import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'

export interface PrivilegeResult {
  stdout: string
  stderr: string
  exitCode: number | null
}

/** Paths that normally need elevated rights to modify. */
export function isSystemPath(target: string): boolean {
  return /^(?:\/etc|\/usr|\/boot|\/lib|\/sbin|\/var\/lib|\/var\/cache|\/run\/(?!user\/))/.test(target)
}

export function isRunningAsRoot(): boolean {
  return typeof process.getuid === 'function' && process.getuid() === 0
}

export function hasPrivileges(): boolean {
  if (isRunningAsRoot()) {
    return true
  }
  try {
    return spawnSync('pkexec', ['--version']).status === 0
  } catch {
    return false
  }
}

function findBinary(name: string): string | null {
  try {
    const res = spawnSync('which', [name], { encoding: 'utf8' })
    if (res.status === 0) {
      const first = res.stdout.split('\n')[0].trim()
      if (first) return first
    }
  } catch {
    // fall through to well-known locations
  }
  for (const candidate of [`/usr/bin/${name}`, `/bin/${name}`]) {
    if (existsSync(candidate)) return candidate
  }
  return null
}

function collectOutput(child: ReturnType<typeof spawn>, input?: string): Promise<PrivilegeResult> {
  return new Promise((resolve, reject) => {
    let stdout = ''
    let stderr = ''
    child.stdout?.on('data', (d: Buffer) => {
      stdout += d.toString()
    })
    child.stderr?.on('data', (d: Buffer) => {
      stderr += d.toString()
    })
    child.on('error', reject)
    child.on('close', (code) => resolve({ stdout, stderr, exitCode: code }))
    if (input !== undefined) {
      child.stdin?.write(input)
    }
    child.stdin?.end()
  })
}

/**
 * Run a binary with elevated rights. No shell is involved: the command and its
 * arguments are passed as an argv array. `pkexec` is preferred; a non-interactive
 * `sudo -n` is the fallback (password handling stays with polkit / sudo).
 */
export async function runPrivileged(
  args: string[],
  input?: string,
  options: { password?: string } = {},
): Promise<PrivilegeResult> {
  if (isRunningAsRoot()) {
    return collectOutput(spawn(args[0], args.slice(1), { stdio: ['pipe', 'pipe', 'pipe'] }), input)
  }

  let last: PrivilegeResult | null = null
  const pkexec = findBinary('pkexec')
  if (pkexec) {
    try {
      last = await collectOutput(
        spawn(pkexec, ['--', ...args], { stdio: ['pipe', 'pipe', 'pipe'] }),
        input,
      )
      if (last.exitCode === 0) return last
    } catch {
      // try sudo below
    }
  }

  const sudo = findBinary('sudo')
  if (sudo) {
    const password = options.password
    const sudoArgs = password ? ['-S', ...args] : ['-n', ...args]
    const stdin = password ? `${password}\n${input ?? ''}` : input
    try {
      const result = await collectOutput(
        spawn(sudo, sudoArgs, { stdio: ['pipe', 'pipe', 'pipe'] }),
        stdin,
      )
      if (result.exitCode === 0) {
        return { ...result, stdout: password ? result.stdout.replace(/^\[sudo\][^\n]*\n/, '') : result.stdout }
      }
      last = result
    } catch {
      // reported below
    }
  }

  if (last) {
    const detail = last.stderr.trim()
    throw new Error(
      `Privileged command failed (${last.exitCode}): ${detail || 'polkit request denied or sudo requires a password'}`,
    )
  }
  throw new Error('No privileged runner available (pkexec/sudo missing)')
}

export async function readFileAsRoot(target: string): Promise<string> {
  const cat = findBinary('cat')
  if (!cat) throw new Error('cat binary not found')
  const result = await runPrivileged([cat, target])
  return result.stdout
}

export async function writeFileAsRoot(target: string, data: string | Buffer): Promise<void> {
  const tee = findBinary('tee')
  if (!tee) throw new Error('tee binary not found')
  const result = await runPrivileged([tee, target], data.toString('utf8'))
  if (result.exitCode !== 0) {
    throw new Error(result.stderr.trim() || 'Failed to write file with elevated rights')
  }
}
