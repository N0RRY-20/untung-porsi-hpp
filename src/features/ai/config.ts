import { useCallback, useEffect, useState } from 'react'
import { useByok } from '@tanstack/ai-react'
import { defineByok } from '@tanstack/ai-react/byok'
import type { Keyring, KeyringStorage } from '@tanstack/ai-react/byok'
import { geminiByok } from '@tanstack/ai-gemini/byok'
import {
  DEFAULT_GEMINI_MODEL,
  isAllowedGeminiModel,
  resolveGeminiModel,
} from './models'
import type { AllowedGeminiModel } from './models'
import type { AiStoredConfig } from './types'

export const AI_STORAGE_KEY = 'untungporsi.ai.v1'
export const AI_CONFIG_EVENT = 'untungporsi:ai-config-change'

function getBrowserStorage(): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function notifyAiConfigChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AI_CONFIG_EVENT))
  }
}

function defaultStoredConfig(): AiStoredConfig {
  return {
    provider: 'gemini',
    apiKey: '',
    textModel: DEFAULT_GEMINI_MODEL,
    visionModel: null,
  }
}

export function readAiConfig(storage?: Storage | null): AiStoredConfig {
  const targetStorage = storage === undefined ? getBrowserStorage() : storage
  if (!targetStorage) return defaultStoredConfig()

  let raw: string | null
  try {
    raw = targetStorage.getItem(AI_STORAGE_KEY)
  } catch {
    return defaultStoredConfig()
  }

  if (!raw) return defaultStoredConfig()

  try {
    const parsed: unknown = JSON.parse(raw)
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return defaultStoredConfig()
    }
    const record = parsed as Record<string, unknown>
    const apiKey = typeof record.apiKey === 'string' ? record.apiKey.trim() : ''
    const textModel = resolveGeminiModel(record.textModel)
    const visionModel = isAllowedGeminiModel(record.visionModel)
      ? record.visionModel
      : null

    return {
      provider: 'gemini',
      apiKey,
      textModel,
      visionModel,
    }
  } catch {
    return defaultStoredConfig()
  }
}

function writeStoredConfig(
  next: AiStoredConfig,
  storage?: Storage | null,
): void {
  const targetStorage = storage === undefined ? getBrowserStorage() : storage
  if (!targetStorage) return

  const cleanedKey = next.apiKey.trim()
  try {
    if (
      cleanedKey.length === 0 &&
      next.textModel === DEFAULT_GEMINI_MODEL &&
      next.visionModel === null
    ) {
      targetStorage.removeItem(AI_STORAGE_KEY)
    } else {
      const payload = {
        provider: 'gemini' as const,
        ...(cleanedKey.length > 0 ? { apiKey: cleanedKey } : {}),
        textModel: next.textModel,
        visionModel: next.visionModel,
      }
      targetStorage.setItem(AI_STORAGE_KEY, JSON.stringify(payload))
    }
  } catch {
    throw new Error('Gagal menyimpan pengaturan AI ke penyimpanan browser.')
  }

  notifyAiConfigChanged()
}

export const localStorageKeyringStorage: KeyringStorage = {
  id: 'untungporsi-localstorage',
  label: 'Penyimpanan lokal browser (untungporsi.ai.v1)',
  persistent: true,
  load(): Keyring {
    const config = readAiConfig()
    return config.apiKey ? { gemini: config.apiKey } : {}
  },
  save(keys: Keyring): void {
    const current = readAiConfig()
    const nextKey = typeof keys.gemini === 'string' ? keys.gemini.trim() : ''
    writeStoredConfig({
      ...current,
      apiKey: nextKey,
    })
  },
  clear(): void {
    const current = readAiConfig()
    writeStoredConfig({
      ...current,
      apiKey: '',
    })
  },
}

export const aiByok = defineByok({
  storage: localStorageKeyringStorage,
  providers: [geminiByok],
})

export function getEffectiveVisionModel(
  config: Pick<AiStoredConfig, 'textModel' | 'visionModel'>,
): AllowedGeminiModel {
  return config.visionModel ?? config.textModel
}

export function isAiActive(storage?: Storage | null): boolean {
  return readAiConfig(storage).apiKey.length > 0
}

export function saveAiModels(
  models: {
    textModel: AllowedGeminiModel
    visionModel: AllowedGeminiModel | null
  },
  storage?: Storage | null,
): void {
  const current = readAiConfig(storage)
  writeStoredConfig(
    {
      ...current,
      textModel: resolveGeminiModel(models.textModel),
      visionModel:
        models.visionModel === null
          ? null
          : resolveGeminiModel(models.visionModel),
    },
    storage,
  )
}

export async function saveAiApiKey(apiKey: string): Promise<void> {
  const trimmed = apiKey.trim()
  if (!trimmed) {
    throw new Error('Kunci API Gemini tidak boleh kosong.')
  }
  await aiByok.update('gemini', trimmed)
}

export async function clearAiApiKey(): Promise<void> {
  await aiByok.clear('gemini')
  const current = readAiConfig()
  if (current.apiKey) {
    writeStoredConfig({ ...current, apiKey: '' })
  }
}

export function useAiConfig() {
  const byokSnapshot = useByok(aiByok)
  const [hydrated, setHydrated] = useState(false)
  const [config, setConfig] = useState<AiStoredConfig>(defaultStoredConfig)

  const refresh = useCallback(() => {
    setConfig(readAiConfig())
  }, [])

  useEffect(() => {
    setHydrated(true)
    refresh()

    function handleStorage(event: StorageEvent) {
      if (event.key === null || event.key === AI_STORAGE_KEY) {
        refresh()
      }
    }

    window.addEventListener('storage', handleStorage)
    window.addEventListener(AI_CONFIG_EVENT, refresh)
    return () => {
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener(AI_CONFIG_EVENT, refresh)
    }
  }, [refresh])

  const geminiStatus = hydrated ? byokSnapshot.status.gemini : undefined
  const isActive =
    hydrated && (config.apiKey.length > 0 || geminiStatus?.state === 'set')
  const maskedKey =
    geminiStatus && 'masked' in geminiStatus ? geminiStatus.masked : null

  return {
    hydrated,
    config,
    isActive,
    maskedKey,
    effectiveVisionModel: getEffectiveVisionModel(config),
    refresh,
  }
}
