import type { RyokuThemeInfo, ThemeName } from '../../../shared/types'
import type { MessageKey } from './i18n'

export interface ThemeDescriptor {
  key: ThemeName
  labelKey: MessageKey
  swatch: [string, string]
  dark: boolean
}

export const THEMES: ThemeDescriptor[] = [
  { key: 'light', labelKey: 'themeLight', swatch: ['#ffffff', '#0f172a'], dark: false },
  { key: 'dark', labelKey: 'themeDark', swatch: ['#0f172a', '#e2e8f0'], dark: true },
  { key: 'nord', labelKey: 'themeNord', swatch: ['#2e3440', '#d8dee9'], dark: true },
  { key: 'amber', labelKey: 'themeAmber', swatch: ['#fffbeb', '#92400e'], dark: false },
  { key: 'ryoku', labelKey: 'themeRyoku', swatch: ['#18130b', '#f3bd6e'], dark: true },
]

export function themeDescriptor(name: string | undefined): ThemeDescriptor {
  return THEMES.find((t) => t.key === name) ?? THEMES[0]
}

const PALETTE_VARS = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950']
  .map((shade) => `--color-slate-${shade}`)

/** Static themes are defined in globals.css; here we only set the mode class. */
export function applyTheme(name: string | undefined): void {
  const root = document.documentElement
  const descriptor = themeDescriptor(name)
  root.dataset.theme = descriptor.key
  root.classList.toggle('dark', descriptor.dark)
  if (descriptor.key !== 'ryoku') {
    for (const variable of PALETTE_VARS) root.style.removeProperty(variable)
    root.style.removeProperty('--hub-accent')
  }
}

function mix(a: string, b: string, aPercent: number): string {
  return `color-mix(in srgb, ${a} ${aPercent}%, ${b})`
}

/** Follow the Ryoku palette: dark/light mode plus its accent colour. */
export function applyRyokuTheme(info: RyokuThemeInfo): void {
  const root = document.documentElement
  const style = root.style
  const bg = info.background
  const fg = info.foreground

  if (info.mode === 'dark') {
    const values: Record<string, string> = {
      '950': bg,
      '900': mix(bg, fg, 88),
      '800': mix(bg, fg, 78),
      '700': mix(bg, fg, 64),
      '600': mix(bg, fg, 52),
      '500': mix(bg, fg, 42),
      '400': mix(fg, bg, 85),
      '300': mix(fg, bg, 70),
      '200': mix(fg, bg, 55),
      '100': mix(fg, bg, 90),
      '50': fg,
    }
    for (const [shade, value] of Object.entries(values)) {
      style.setProperty(`--color-slate-${shade}`, value)
    }
  } else {
    const values: Record<string, string> = {
      '50': bg,
      '100': mix(bg, fg, 85),
      '200': mix(bg, fg, 70),
      '300': mix(bg, fg, 50),
      '400': mix(bg, fg, 30),
      '500': mix(bg, fg, 20),
      '600': mix(bg, fg, 10),
      '700': fg,
      '800': fg,
      '900': fg,
      '950': fg,
    }
    for (const [shade, value] of Object.entries(values)) {
      style.setProperty(`--color-slate-${shade}`, value)
    }
  }

  style.setProperty('--hub-accent', info.accent)
  root.dataset.theme = 'ryoku'
  root.classList.toggle('dark', info.mode === 'dark')
}
