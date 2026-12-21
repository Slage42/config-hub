import { Terminal } from '@xterm/xterm'
import { useEffect, useRef } from 'react'
import { killTerminal, onTerminalData, resizeTerminal, writeToTerminal } from '../../lib/api'

interface TerminalPaneProps {
  id: string
}

export function TerminalPane({ id }: TerminalPaneProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const term = new Terminal({
      cols: 80,
      rows: 24,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      fontSize: 13,
      cursorBlink: true,
      theme: { background: '#000000', foreground: '#e2e8f0' },
    })
    // term.open() is required to attach xterm's DOM (and its CSS-dependent layout).
    term.open(container)
    term.focus()

    const unsubscribe = onTerminalData((payload: { id: string; data: string }) => {
      if (payload.id === id) {
        term.write(payload.data)
      }
    })
    const input = term.onData((data: string) => {
      void writeToTerminal(id, data)
    })

    let lastCols = 0
    let lastRows = 0
    const observer = new ResizeObserver(() => {
      const rect = container.getBoundingClientRect()
      const cols = Math.max(20, Math.floor(rect.width / 8))
      const rows = Math.max(10, Math.floor(rect.height / 17))
      if (cols === lastCols && rows === lastRows) return
      lastCols = cols
      lastRows = rows
      term.resize(cols, rows)
      void resizeTerminal(id, cols, rows)
    })
    observer.observe(container)

    return () => {
      unsubscribe()
      input.dispose()
      observer.disconnect()
      term.dispose()
      void killTerminal(id)
    }
  }, [id])

  return (
    <div
      ref={containerRef}
      onClick={() => containerRef.current?.querySelector('textarea')?.focus()}
      className="h-full min-h-0 w-full bg-black"
    />
  )
}
