import { useT } from '../../lib/i18n'

interface TopbarProps {
  onOpenSettings: () => void
}

export function Topbar({ onOpenSettings }: TopbarProps) {
  const t = useT()
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-900">
      <h1 className="text-sm font-semibold">{t('appName')}</h1>
      <button
        type="button"
        onClick={onOpenSettings}
        className="ml-2 rounded-md border border-slate-300 px-2 py-1 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        {t('settings')}
      </button>
      <span className="ml-auto text-xs text-slate-400">{t('linuxConfigManager')}</span>
    </header>
  )
}
