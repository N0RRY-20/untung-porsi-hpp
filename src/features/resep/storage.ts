import { validateResepPayload } from './validation'
import type { ResepDetail, ResepPayload, SaveResepResult } from './types'

export const RESEP_STORAGE_KEY = 'untungporsi.resep.v1'
export const RESEP_STORAGE_EVENT = 'untungporsi:resep-change'

type ResepStore = {
  version: 1
  items: ResepDetail[]
}

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isIsoDate(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value) &&
    !Number.isNaN(Date.parse(value))
  )
}

function browserStorage(): Storage {
  if (typeof window === 'undefined') {
    throw new Error('Penyimpanan resep hanya tersedia di browser.')
  }

  try {
    return window.localStorage
  } catch {
    throw new Error('Penyimpanan browser tidak dapat diakses.')
  }
}

function invalidStoredData(): Error {
  return new Error(
    'Data resep di browser rusak atau formatnya tidak valid. Data tidak dihapus atau ditimpa.',
  )
}

function parseDetail(value: unknown): ResepDetail | null {
  if (!isRecord(value)) return null
  if (typeof value.id !== 'string' || !uuidPattern.test(value.id)) return null
  if (!isIsoDate(value.dibuatPada) || !isIsoDate(value.diubahPada)) return null

  const payload = { ...value }
  delete payload.id
  delete payload.dibuatPada
  delete payload.diubahPada
  const validation = validateResepPayload(payload)
  if (!validation.ok) return null

  return {
    ...validation.payload,
    id: value.id,
    dibuatPada: value.dibuatPada,
    diubahPada: value.diubahPada,
  }
}

function readStore(): ResepStore {
  let raw: string | null
  try {
    raw = browserStorage().getItem(RESEP_STORAGE_KEY)
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Penyimpanan')) {
      throw error
    }
    throw new Error('Gagal membaca data resep dari penyimpanan browser.')
  }

  if (raw === null) return { version: 1, items: [] }

  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    throw invalidStoredData()
  }

  if (!isRecord(value)) throw invalidStoredData()
  if (value.version !== 1) {
    throw new Error(
      `Data resep memakai versi ${String(value.version)}. Perbarui aplikasi sebelum mengubah data; data tetap utuh.`,
    )
  }
  if (!Array.isArray(value.items)) throw invalidStoredData()

  const items = value.items.map(parseDetail)
  if (items.some((item) => item === null)) throw invalidStoredData()
  return { version: 1, items: items as ResepDetail[] }
}

function isQuotaExceeded(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === 'QuotaExceededError' ||
      error.code === 22 ||
      error.code === 1014)
  )
}

function writeStore(items: ResepDetail[]): void {
  const store: ResepStore = { version: 1, items }
  try {
    browserStorage().setItem(RESEP_STORAGE_KEY, JSON.stringify(store))
  } catch (error) {
    if (isQuotaExceeded(error)) {
      throw new Error(
        'Penyimpanan browser penuh. Export resep sebagai cadangan atau hapus resep sebelum mencoba lagi.',
      )
    }
    if (error instanceof Error && error.message.startsWith('Penyimpanan')) {
      throw error
    }
    throw new Error('Gagal menyimpan resep ke penyimpanan browser.')
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(RESEP_STORAGE_EVENT))
  }
}

function validatedPayload(
  input: unknown,
):
  | { ok: true; payload: ResepPayload }
  | Extract<SaveResepResult, { ok: false }> {
  const validation = validateResepPayload(input)
  return validation.ok ? { ok: true, payload: validation.payload } : validation
}

export function listResep(): ResepDetail[] {
  return readStore().items.sort(
    (a, b) => Date.parse(b.diubahPada) - Date.parse(a.diubahPada),
  )
}

export function getResep(id: string): ResepDetail | null {
  return readStore().items.find((item) => item.id === id) ?? null
}

export function createResep(input: unknown): SaveResepResult {
  const validation = validatedPayload(input)
  if (!validation.ok) return validation

  const now = new Date().toISOString()
  const id = globalThis.crypto.randomUUID()

  const store = readStore()
  writeStore([
    ...store.items,
    { ...validation.payload, id, dibuatPada: now, diubahPada: now },
  ])
  return { ok: true, id }
}

export function updateResep(id: string, input: unknown): SaveResepResult {
  const validation = validatedPayload(input)
  if (!validation.ok) return validation

  const store = readStore()
  const index = store.items.findIndex((item) => item.id === id)
  if (index < 0) return { ok: false, message: 'Resep tidak ditemukan.' }

  const current = store.items[index]
  const items = [...store.items]
  items[index] = {
    ...validation.payload,
    id,
    dibuatPada: current.dibuatPada,
    diubahPada: new Date().toISOString(),
  }
  writeStore(items)
  return { ok: true, id }
}

export function deleteResep(id: string): { ok: boolean } {
  const store = readStore()
  const items = store.items.filter((item) => item.id !== id)
  if (items.length === store.items.length) return { ok: false }
  writeStore(items)
  return { ok: true }
}

export function mergeResep(itemsToMerge: ResepDetail[]): void {
  const store = readStore()
  const merged = new Map(store.items.map((item) => [item.id, item]))

  for (const item of itemsToMerge) {
    const validItem = parseDetail(item)
    if (!validItem) throw new Error('Ada resep cadangan yang tidak valid.')
    merged.set(validItem.id, validItem)
  }

  writeStore([...merged.values()])
}
