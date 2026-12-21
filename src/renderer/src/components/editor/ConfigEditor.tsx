import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { ConfigEntry } from '../../../../shared/types'
import { readConfig, saveConfig } from '../../lib/api'
import { useT } from '../../lib/i18n'

interface ConfigEditorProps {
  config: ConfigEntry
  onClose?: () => void
  onOpenTerminal?: (path: string) => void
  compact?: boolean
}

function needsRoot(target: string): boolean {
  return /^\/(?:etc|usr|boot|lib|sbin|var\/lib|var\/cache|run\/)/.test(target)
}

/** In-app config editor: reads the real file, edits it and writes with backups. */
export function ConfigEditor({ config, onClose, onOpenTerminal, compact = false }: ConfigEditorProps) {
  const t = useT()
  const [content, setContent] = useState('')
  const [original, setOriginal] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const gutterRef = useRef<HTMLPreElement>(null)

  const reload = async (): Promise<void> => {
    setLoading(true)
    setError(null)
    try {
      const result = await readConfig(config.id)
      if (result === null) {
        setContent('')
        setOriginal('')
        setError(t('missingFile'))
      } else {
        setContent(result.content)
        setOriginal(result.content)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void reload()
    // Reload only when another config is opened; `reload()` itself is a manual action.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.id])

  const save = async (): Promise<void> => {
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      await saveConfig(config.id, content)
      setOriginal(content)
      setSavedAt(new Date().toLocaleTimeString())
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault()
      void save()
      return
    }
    if (event.key === 'Tab') {
      event.preventDefault()
      const el = event.currentTarget
      const start = el.selectionStart
      const end = el.selectionEnd
      setContent(`${content.slice(0, start)}  ${content.slice(end)}`)
      requestAnimationFrame(() => {
        el.selectionStart = start + 2
        el.selectionEnd = start + 2
      })
    }
  }

  const lineCount = content.split('\n').length
  const gutter = Array.from({ length: lineCount }, (_, i) => i + 1).join('\n')
  const dirty = content !== original

  return (
    <div className="editor-surface flex h-full min-h-0 flex-col rounded-md border border-slate-200 dark:border-slate-800">
      <header className="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{config.title}</div>
          <div className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {config.path}
          </div>
        </div>
        {needsRoot(config.path) ? (
          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-900 dark:text-amber-200">
            <span className="h-1.5 w-1.5 rounded-full bg-hub-accent" />
            {t('root')}
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => void save()}
          disabled={!dirty || saving || loading}
          className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900"
          title={t('save')}
        >
          {saving ? t('saving') : t('save')}
        </button>
        <button
          type="button"
          onClick={() => void reload()}
          className="rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          title={t('reload')}
        >
          {t('reload')}
        </button>
        {onOpenTerminal ? (
          <button
            type="button"
            onClick={() => onOpenTerminal(config.path)}
            className="rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            title={t('openInTerminal')}
          >
            {t('terminal')}
          </button>
        ) : null}
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            title={t('closeEditor')}
          >
            ✕
          </button>
        ) : null}
      </header>

      {error ? (
        <div className="shrink-0 border-b border-amber-300 bg-amber-50 px-3 py-1.5 text-xs text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="flex flex-1 items-center justify-center bg-white text-sm text-slate-500 dark:bg-slate-900">{t('loading')}</div>
      ) : (
        <div className="editor-body flex min-h-0 flex-1 overflow-hidden" style={{ fontFamily: 'var(--editor-font, ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace)' }}>
          <pre
            ref={gutterRef}
            aria-hidden="true"
            className="editor-gutter w-12 shrink-0 select-none overflow-hidden border-r border-slate-200 p-2 text-right text-[12px] leading-5 text-slate-400 dark:border-slate-800"
          >
            {gutter}
          </pre>
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={onKeyDown}
            onScroll={(e) => {
              if (gutterRef.current) {
                gutterRef.current.scrollTop = e.currentTarget.scrollTop
              }
            }}
            wrap="off"
            spellCheck={false}
            aria-label={t('editTitle', config.path)}
            className={`editor-text h-full w-full resize-none bg-transparent p-2 text-[12px] leading-5 text-slate-800 outline-none dark:text-slate-100 ${
              compact ? '' : ''
            }`}
          />
        </div>
      )}

      <footer className="flex shrink-0 items-center gap-3 border-t border-slate-200 bg-white px-3 py-1 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <span className={dirty ? 'font-medium text-amber-600 dark:text-amber-300' : ''}>
          {dirty ? t('unsaved') : savedAt ? t('savedAt', savedAt) : t('noChanges')}
        </span>
        <span>{t('lines', lineCount)}</span>
        <span>{t('chars', content.length)}</span>
        <span className="ml-auto">{t('saveHint')}</span>
      </footer>
    </div>
  )
}
