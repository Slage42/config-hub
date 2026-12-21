import { readFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { RyokuThemeInfo } from '../../shared/types'

/**
 * Read-only observer for the Ryoku palette. Ryoku owns ~/.cache/ryoku/colors.json
 * (written by its shell daemon); this service never writes to it. The GUI path
 * for changing it is the wallpaper picker (Super+W).
 */
const PALETTE_PATH = path.join(os.homedir(), '.cache', 'ryoku', 'colors.json')

function hex(value: unknown): string | null {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value : null
}

function luminance(color: string): number {
  const r = parseInt(color.slice(1, 3), 16) / 255
  const g = parseInt(color.slice(3, 5), 16) / 255
  const b = parseInt(color.slice(5, 7), 16) / 255
  const linear = (c: number): number => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

export function readRyokuTheme(): RyokuThemeInfo | null {
  let palette: Record<string, unknown>
  try {
    palette = JSON.parse(readFileSync(PALETTE_PATH, 'utf8')) as Record<string, unknown>
  } catch {
    return null
  }

  const background = hex(palette.background) ?? hex(palette.surface)
  if (!background) return null

  const mode = luminance(background) < 0.35 ? 'dark' : 'light'
  return {
    mode,
    accent: hex(palette.primary) ?? hex(palette.color2) ?? '#f3bd6e',
    background,
    foreground: hex(palette.foreground) ?? (mode === 'dark' ? '#ede1d4' : '#18130b'),
  }
}
