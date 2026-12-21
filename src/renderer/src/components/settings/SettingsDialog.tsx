import { useEffect, useState } from 'react'
import type { RyokuThemeInfo, ThemeName } from '../../../../shared/types'
import { useSettingsStore } from '../../stores/settings-store'
import { fetchRyokuTheme } from '../../lib/api'
import { useT } from '../../lib/i18n'
import { THEMES } from '../../lib/theme'

interface SettingsDialogProps {
  open: boolean
  onClose: () => void
}

function choiceClass(active: boolean): string {
  return `rounded-md border px-3 py-1.5 text-sm ${
    active
      ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
      : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
  }`
}

export function SettingsDialog({ open, onClose }: SettingsDialogProps) {
  const { values, error, setValue } = useSettingsStore()
  const t = useT()
  const language = values.language === 'ru' ? 'ru' : 'en'
  const theme = (values.theme ?? 'light') as ThemeName
  const terminalEditor = values.terminalEditor ?? 'vim'
  const [ryokuInfo, setRyokuInfo] = useState<RyokuThemeInfo | null>(null)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    void fetchRyokuTheme()
      .then((info) => {
        if (!cancelled) setRyokuInfo(info)
      })
      .catch(() => {
        if (!cancelled) setRyokuInfo(null)
      })
    return () => {
      cancelled = true
    }
  }, [open, theme])

  if (!open) {
    return null
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg bg-white p-6 shadow-xl dark:bg-slate-900">
        <h2 className="text-base font-semibold">{t('settings')}</h2>

        <div className="mt-6">
          <label className="text-sm font-medium">{t('language')}</label>
          <div className="mt-2 flex gap-2">
            {(['en', 'ru'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => void setValue('language', lang)}
                className={choiceClass(language === lang)}
              >
                {lang === 'en' ? t('english') : t('russian')}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <label className="text-sm font-medium">{t('theme')}</label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {THEMES.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => void setValue('theme', item.key)}
                className={choiceClass(theme === item.key)}
              >
                <span className="flex items-center gap-2">
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-300"
                    style={{ background: `linear-gradient(135deg, ${item.swatch[0]} 50%, ${item.swatch[1]} 50%)` }}
                  />
                  {t(item.labelKey)}
                </span>
              </button>
            ))}
          </div>
          {theme === 'ryoku' ? (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {ryokuInfo
                ? t(
                    'ryokuThemeFound',
                    ryokuInfo.mode === 'dark' ? t('ryokuModeDark') : t('ryokuModeLight'),
                    ryokuInfo.accent,
                  )
                : t('ryokuThemeMissing')}
            </p>
          ) : null}
        </div>

        <div className="mt-6">
          <label className="text-sm font-medium">{t('terminalEditor')}</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {['vim', 'nvim', 'nano', 'helix'].map((editor) => (
              <button
                key={editor}
                type="button"
                onClick={() => void setValue('terminalEditor', editor)}
                className={choiceClass(terminalEditor === editor)}
              >
                {editor}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <label className="text-sm font-medium">{t('editorOpacity')}</label>
          <div className="mt-2 flex items-center gap-3">
            <input
              type="range"
              min="0.3"
              max="1"
              step="0.05"
              value={values.editorOpacity ?? '1'}
              onChange={(e) => void setValue('editorOpacity', e.target.value)}
              className="w-full"
            />
            <span className="w-12 text-right text-xs text-slate-500 dark:text-slate-400">
              {Math.round(parseFloat(values.editorOpacity ?? '1') * 100)}%
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t('editorOpacityHint')}</p>
        </div>

        <div className="mt-6">
          <label className="text-sm font-medium">{t('editorFont')}</label>
          <select
            value={values.editorFont ?? 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'}
            onChange={(e) => void setValue('editorFont', e.target.value)}
            className="mt-2 w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            style={{ fontFamily: values.editorFont, colorScheme: document.documentElement.classList.contains('dark') ? 'dark' : 'light' }}
          >
            {[
              ['System Mono', 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'],
              ['JetBrains Mono', '"JetBrains Mono", ui-monospace, monospace'],
              ['Fira Code', '"Fira Code", ui-monospace, monospace'],
              ['Cascadia Code', '"Cascadia Code", ui-monospace, monospace'],
              ['Source Code Pro', '"Source Code Pro", ui-monospace, monospace'],
              ['Iosevka', '"Iosevka", "Iosevka Term", ui-monospace, monospace'],
              ['Hack', '"Hack", ui-monospace, monospace'],
              ['DejaVu Sans Mono', '"DejaVu Sans Mono", ui-monospace, monospace'],
              ['Ubuntu Mono', '"Ubuntu Mono", ui-monospace, monospace'],
              ['Noto Sans Mono', '"Noto Sans Mono", ui-monospace, monospace'],
            ].map(([label, value]) => (
              <option key={label} value={value} style={{ fontFamily: value }}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {error ? <p className="mt-4 text-sm text-red-500">{error}</p> : null}

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-slate-900 px-3 py-1.5 text-sm text-white dark:bg-slate-100 dark:text-slate-900"
          >
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  )
}
