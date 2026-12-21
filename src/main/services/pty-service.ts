import { spawn } from 'node-pty'
import type { IPty } from 'node-pty'

type DataHandler = (data: string) => void

const sessions = new Map<string, IPty>()
const listeners = new Map<string, Set<DataHandler>>()

function emit(id: string, data: string) {
  const set = listeners.get(id)
  if (set) {
    for (const handler of set) {
      handler(data)
    }
  }
}

export function createPty(
  id: string,
  command: string,
  args: string[],
  cwd: string | undefined,
  onData: (id: string, data: string) => void,
): void {
  // Avoid leaking a previous PTY when the same pane id is reopened/restored.
  if (sessions.has(id)) {
    killPty(id)
  }

  const term = spawn(command, args, {
    name: id,
    cwd,
    cols: 80,
    rows: 24,
  })

  term.onData((data: string) => {
    emit(id, data)
    onData(id, data)
  })

  sessions.set(id, term)
}

export function writeToPty(id: string, data: string): void {
  const term = sessions.get(id)
  if (term) {
    term.write(data)
  }
}

export function resizePty(id: string, cols: number, rows: number): void {
  const term = sessions.get(id)
  if (term) {
    term.resize(cols, rows)
  }
}

export function killPty(id: string): void {
  const term = sessions.get(id)
  if (term) {
    term.kill()
    sessions.delete(id)
  }
}

export function onPtyData(id: string, handler: DataHandler): () => void {
  if (!listeners.has(id)) {
    listeners.set(id, new Set())
  }
  listeners.get(id)!.add(handler)
  return () => {
    listeners.get(id)!.delete(handler)
  }
}
