import type { GeminiTextModel } from '@tanstack/ai-gemini'

export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash' as const

export interface CuratedGeminiModel {
  id: GeminiTextModel
  label: string
  description: string
}

export const CURATED_GEMINI_MODELS = [
  {
    id: 'gemini-2.5-flash',
    label: 'Gemini 2.5 Flash (Disarankan)',
    description: 'Cepat, hemat kuota, cocok untuk teks & baca foto struk.',
  },
  {
    id: 'gemini-2.5-flash-lite',
    label: 'Gemini 2.5 Flash-Lite',
    description: 'Paling ringan & hemat kuota untuk tugas sederhana.',
  },
  {
    id: 'gemini-3.1-flash-lite',
    label: 'Gemini 3.1 Flash-Lite',
    description: 'Generasi baru yang ringan untuk tanya jawab & ekstrak data.',
  },
  {
    id: 'gemini-3-flash-preview',
    label: 'Gemini 3 Flash Preview',
    description: 'Respons cepat dengan penalaran lebih kuat.',
  },
  {
    id: 'gemini-2.5-pro',
    label: 'Gemini 2.5 Pro',
    description: 'Analisis paling mendalam, konsumsi kuota lebih besar.',
  },
] as const satisfies ReadonlyArray<CuratedGeminiModel>

export type AllowedGeminiModel = (typeof CURATED_GEMINI_MODELS)[number]['id']

const allowedModelSet = new Set<string>(
  CURATED_GEMINI_MODELS.map((model) => model.id),
)

export function isAllowedGeminiModel(
  value: unknown,
): value is AllowedGeminiModel {
  return typeof value === 'string' && allowedModelSet.has(value)
}

export function resolveGeminiModel(value: unknown): AllowedGeminiModel {
  return isAllowedGeminiModel(value) ? value : DEFAULT_GEMINI_MODEL
}
