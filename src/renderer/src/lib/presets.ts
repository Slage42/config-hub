import type { PresetCandidate } from '../../../shared/types'
import { scanPresets as scanPresetsApi } from './api'

export async function scanPresets(): Promise<PresetCandidate[]> {
  return scanPresetsApi()
}
