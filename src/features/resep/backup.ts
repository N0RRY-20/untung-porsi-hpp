import { listResep, mergeResep } from './storage'
import { validateResepPayload } from './validation'
import type { ResepDetail } from './types'

type ResepBackup = {
  version: 1
  items: ResepDetail[]
}

export type BackupImportResult = {
  imported: number
  skipped: number
}

function backupItem(value: unknown): ResepDetail | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null
  }
  const item = value as Record<string, unknown>
  if (
    typeof item.id !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      item.id,
    ) ||
    typeof item.dibuatPada !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(item.dibuatPada) ||
    Number.isNaN(Date.parse(item.dibuatPada)) ||
    typeof item.diubahPada !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(item.diubahPada) ||
    Number.isNaN(Date.parse(item.diubahPada))
  ) {
    return null
  }

  const payload = { ...item }
  delete payload.id
  delete payload.dibuatPada
  delete payload.diubahPada
  const validation = validateResepPayload(payload)
  if (!validation.ok) return null

  return {
    ...validation.payload,
    id: item.id,
    dibuatPada: item.dibuatPada,
    diubahPada: item.diubahPada,
  }
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Gagal membaca file cadangan.'))
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Isi file cadangan tidak dapat dibaca.'))
        return
      }
      resolve(reader.result)
    }
    reader.readAsText(file)
  })
}

export function exportResepBackup(): void {
  const backup: ResepBackup = { version: 1, items: listResep() }
  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: 'application/json',
  })
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const today = new Date()
  const date = [today.getFullYear(), today.getMonth() + 1, today.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0'))
    .join('-')

  link.href = objectUrl
  link.download = `untungporsi-resep-${date}.json`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
}

export async function importResepBackup(
  file: File,
): Promise<BackupImportResult> {
  if (
    !file.name.toLowerCase().endsWith('.json') &&
    file.type !== 'application/json'
  ) {
    throw new Error('Pilih file cadangan berformat JSON.')
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(await readFile(file))
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error('File JSON rusak. Data resep yang ada tetap utuh.')
    }
    throw error
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(
      'File ini bukan cadangan resep yang valid. Data lama tetap utuh.',
    )
  }

  const backup = parsed as { version?: unknown; items?: unknown }
  if (backup.version !== 1) {
    throw new Error(
      `Versi cadangan ${String(backup.version)} tidak didukung. Data lama tetap utuh.`,
    )
  }
  if (!Array.isArray(backup.items)) {
    throw new Error('Bentuk file cadangan tidak valid. Data lama tetap utuh.')
  }

  const validItems: ResepDetail[] = []
  let skipped = 0
  for (const item of backup.items) {
    const validItem = backupItem(item)
    if (validItem) validItems.push(validItem)
    else skipped += 1
  }

  if (validItems.length > 0) mergeResep(validItems)
  return { imported: validItems.length, skipped }
}
