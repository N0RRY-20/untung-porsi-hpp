import type { Unit } from '#/features/kalkulator/types'
import {
  KonsultanOutputSchema,
  ScanStrukOutputSchema,
  SulapResepOutputSchema,
} from './schemas'
import type {
  DuplicateBahanGroup,
  SanitizedKonsultanResult,
  SanitizedScanStrukResult,
  SanitizedSulapResepResult,
  UsulanBahanItem,
  UsulanBiayaLainItem,
} from './types'

export const VALID_UNITS: readonly Unit[] = ['g', 'kg', 'ml', 'l', 'pcs']

const UNIT_FAMILY: Record<Unit, 'massa' | 'volume' | 'hitung'> = {
  g: 'massa',
  kg: 'massa',
  ml: 'volume',
  l: 'volume',
  pcs: 'hitung',
}

const MAX_REASONABLE_PRICE = 50_000_000

export function normalizeStrictUnit(value: unknown): Unit | null {
  if (typeof value !== 'string') return null
  const normalized = value.trim().toLowerCase()
  if (
    normalized === 'g' ||
    normalized === 'kg' ||
    normalized === 'ml' ||
    normalized === 'l' ||
    normalized === 'pcs'
  ) {
    return normalized
  }
  return null
}

export function areUnitFamiliesCompatible(a: Unit, b: Unit): boolean {
  return UNIT_FAMILY[a] === UNIT_FAMILY[b]
}

export function extractJsonFromText(raw: string): unknown {
  const trimmed = raw.replace(/^\uFEFF/, '').trim()
  if (!trimmed) {
    throw new Error('Respons AI kosong.')
  }

  try {
    return JSON.parse(trimmed)
  } catch {
    // Lanjut coba ekstrak dari blok markdown atau teks sekitar
  }

  const fenceMatch = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed)
  if (fenceMatch?.[1]) {
    try {
      return JSON.parse(fenceMatch[1].trim())
    } catch {
      // Lanjut cari objek/array terluar
    }
  }

  const firstBrace = trimmed.indexOf('{')
  const firstBracket = trimmed.indexOf('[')
  let start = -1
  let openChar = '{'
  let closeChar = '}'

  if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
    start = firstBrace
  } else if (firstBracket !== -1) {
    start = firstBracket
    openChar = '['
    closeChar = ']'
  }

  if (start !== -1) {
    const end = trimmed.lastIndexOf(closeChar)
    if (end > start && trimmed[start] === openChar) {
      const candidate = trimmed.slice(start, end + 1)
      try {
        return JSON.parse(candidate)
      } catch {
        // Jatuh ke error di bawah
      }
    }
  }

  throw new Error('Format hasil AI tidak valid. Coba ulangi atau isi manual.')
}

function normalizeIngredientName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ')
}

function isFinitePositive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isPriceUnreasonable(harga: number | null): boolean {
  if (harga === null || !Number.isFinite(harga)) return true
  return harga <= 0 || harga > MAX_REASONABLE_PRICE
}

export function computeDuplicateGroups(
  items: UsulanBahanItem[],
): DuplicateBahanGroup[] {
  const byName = new Map<string, UsulanBahanItem[]>()
  for (const item of items) {
    const key = normalizeIngredientName(item.nama)
    if (!key) continue
    const list = byName.get(key)
    if (list) {
      list.push(item)
    } else {
      byName.set(key, [item])
    }
  }

  const groups: DuplicateBahanGroup[] = []
  for (const [normalizedName, groupItems] of byName.entries()) {
    if (groupItems.length < 2) continue

    const totalHarga = groupItems.reduce((sum, item) => {
      const parsed = Number(item.hargaBeli)
      return sum + (Number.isFinite(parsed) && parsed >= 0 ? parsed : 0)
    }, 0)

    const units = new Set(groupItems.map((item) => item.satuanBeli))
    const sharedUnit = units.size === 1 ? groupItems[0].satuanBeli : null

    let totalJumlah: number | null = null
    if (sharedUnit !== null) {
      const quantities = groupItems.map((item) =>
        item.jumlahBeli.trim() === '' ? null : Number(item.jumlahBeli),
      )
      if (quantities.every((q): q is number => isFinitePositive(q))) {
        totalJumlah = quantities.reduce((sum, q) => sum + q, 0)
      }
    }

    groups.push({
      normalizedName,
      displayName: groupItems[0].nama,
      itemIds: groupItems.map((item) => item.id),
      totalHarga,
      totalJumlah,
      satuan: sharedUnit,
    })
  }

  return groups
}

export function sanitizeScanStrukResult(
  raw: unknown,
): SanitizedScanStrukResult {
  const input = typeof raw === 'string' ? extractJsonFromText(raw) : raw
  const parsed = ScanStrukOutputSchema.safeParse(input)

  if (!parsed.success) {
    throw new Error(
      'Hasil pembacaan struk tidak lengkap atau tidak bisa dikenali.',
    )
  }

  const items: UsulanBahanItem[] = []
  const rejectedNotes: string[] = []

  parsed.data.items.forEach((entry, index) => {
    const nama = entry.nama.trim()
    if (!nama) return

    const rawUnit = entry.satuanTebak?.trim() ?? ''
    let resolvedUnit: Unit = 'g'

    if (rawUnit !== '') {
      const strictUnit = normalizeStrictUnit(rawUnit)
      if (strictUnit === null) {
        rejectedNotes.push(
          `"${nama}" dilewati karena satuan "${rawUnit}" belum didukung (hanya g, kg, ml, l, atau pcs).`,
        )
        return
      }
      resolvedUnit = strictUnit
    }

    const hargaInvalid = isPriceUnreasonable(entry.harga)
    const hargaBeli =
      entry.harga !== null && Number.isFinite(entry.harga) && entry.harga >= 0
        ? String(Math.round(entry.harga))
        : ''

    const jumlahBeli =
      rawUnit !== '' && isFinitePositive(entry.jumlah)
        ? String(Math.round(entry.jumlah * 1000) / 1000)
        : ''

    let warning: string | undefined
    if (hargaInvalid) {
      warning =
        'Harga terbaca kosong, 0, atau terlalu besar — cek ulang sebelum dipakai.'
    } else if (jumlahBeli === '') {
      warning =
        'Ukuran beli tidak tertulis di struk — isi jumlah & satuan beli secara manual.'
    }

    items.push({
      id: `scan-${index + 1}`,
      selected: true,
      nama,
      dipakai: '',
      satuanDipakai: resolvedUnit,
      hargaBeli,
      jumlahBeli,
      satuanBeli: resolvedUnit,
      ...(warning ? { warning } : {}),
    })
  })

  const duplicateGroups = computeDuplicateGroups(items)
  const catatan = parsed.data.catatan?.trim() || null

  return {
    items,
    duplicateGroups,
    rejectedNotes,
    catatan,
  }
}

function asNonStrictObject(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null
  }
  return value as Record<string, unknown>
}

export function sanitizeSulapResepResult(
  raw: unknown,
): SanitizedSulapResepResult {
  const input = typeof raw === 'string' ? extractJsonFromText(raw) : raw
  const strictParsed = SulapResepOutputSchema.safeParse(input)

  const record = strictParsed.success
    ? (strictParsed.data as unknown as Record<string, unknown>)
    : asNonStrictObject(input)

  if (!record) {
    throw new Error('Draft resep dari AI tidak valid. Coba ulangi.')
  }

  const nama =
    typeof record.nama === 'string' && record.nama.trim()
      ? record.nama.trim()
      : ''
  const rawServings = record.jumlahPorsi
  const jumlahPorsi =
    typeof rawServings === 'number' &&
    Number.isInteger(rawServings) &&
    rawServings > 0
      ? String(rawServings)
      : '10'

  const rawBahan = Array.isArray(record.bahan) ? record.bahan : []
  const rawBiayaLain = Array.isArray(record.biayaLain) ? record.biayaLain : []

  if (rawBahan.length === 0) {
    throw new Error('AI belum menghasilkan daftar bahan. Coba lagi.')
  }

  const bahan: UsulanBahanItem[] = []
  const rejectedNotes: string[] = []

  rawBahan.forEach((entry, index) => {
    const item = asNonStrictObject(entry)
    if (!item) return

    const namaBahan = typeof item.nama === 'string' ? item.nama.trim() : ''
    if (!namaBahan) return

    const satuanDipakai = normalizeStrictUnit(item.satuanDipakai)
    const satuanBeli = normalizeStrictUnit(item.satuanBeli)

    if (!satuanDipakai || !satuanBeli) {
      rejectedNotes.push(
        `Bahan "${namaBahan}" dilewati karena satuannya tidak didukung (harus g, kg, ml, l, atau pcs).`,
      )
      return
    }

    if (!areUnitFamiliesCompatible(satuanDipakai, satuanBeli)) {
      rejectedNotes.push(
        `Bahan "${namaBahan}" dilewati karena satuan dipakai (${satuanDipakai}) dan satuan beli (${satuanBeli}) beda keluarga.`,
      )
      return
    }

    const dipakai = isFinitePositive(item.dipakai)
      ? String(Math.round(item.dipakai * 1000) / 1000)
      : ''
    const jumlahBeli = isFinitePositive(item.jumlahBeli)
      ? String(Math.round(item.jumlahBeli * 1000) / 1000)
      : ''
    const hargaBeli = isFiniteNonNegative(item.hargaBeli)
      ? String(Math.round(item.hargaBeli))
      : ''

    const missingFields =
      dipakai === '' || jumlahBeli === '' || hargaBeli === ''
    const suspiciousPrice =
      hargaBeli !== '' && isPriceUnreasonable(Number(hargaBeli))

    let warning: string | undefined
    if (missingFields) {
      warning = 'Sebagian angka kosong — lengkapi dulu sebelum dipakai.'
    } else if (suspiciousPrice) {
      warning = 'Cek ulang estimasi harga bahan ini.'
    }

    bahan.push({
      id: `sulap-bahan-${index + 1}`,
      selected: true,
      nama: namaBahan,
      dipakai,
      satuanDipakai,
      hargaBeli,
      jumlahBeli,
      satuanBeli,
      isEstimate: true,
      ...(warning ? { warning } : {}),
    })
  })

  const biayaLain: UsulanBiayaLainItem[] = []
  rawBiayaLain.forEach((entry, index) => {
    const item = asNonStrictObject(entry)
    if (!item) return

    const namaBiaya = typeof item.nama === 'string' ? item.nama.trim() : ''
    if (!namaBiaya) return

    const nominalPerPorsi = isFiniteNonNegative(item.nominalPerPorsi)
      ? String(Math.round(item.nominalPerPorsi))
      : ''

    biayaLain.push({
      id: `sulap-biaya-${index + 1}`,
      selected: true,
      nama: namaBiaya,
      nominalPerPorsi,
      isEstimate: true,
      ...(nominalPerPorsi === ''
        ? { warning: 'Isi nominal biaya per porsi secara manual.' }
        : {}),
    })
  })

  const lowerCostNames = biayaLain.map((item) => item.nama.toLowerCase())
  const missingCoreCosts: string[] = []
  if (
    !lowerCostNames.some(
      (n) => n.includes('tenaga') || n.includes('upah') || n.includes('kerja'),
    )
  ) {
    missingCoreCosts.push('Tenaga kerja')
  }
  if (
    !lowerCostNames.some(
      (n) =>
        n.includes('gas') || n.includes('listrik') || n.includes('operasional'),
    )
  ) {
    missingCoreCosts.push('Gas/listrik')
  }
  if (
    !lowerCostNames.some(
      (n) =>
        n.includes('kemasan') ||
        n.includes('bungkus') ||
        n.includes('dus') ||
        n.includes('cup'),
    )
  ) {
    missingCoreCosts.push('Kemasan')
  }

  const catatan =
    typeof record.catatan === 'string' ? record.catatan.trim() : ''

  return {
    nama,
    jumlahPorsi,
    bahan,
    biayaLain,
    rejectedNotes,
    missingCoreCosts,
    catatan: catatan || null,
  }
}

export function sanitizeKonsultanResult(
  raw: unknown,
): SanitizedKonsultanResult {
  const input = typeof raw === 'string' ? extractJsonFromText(raw) : raw
  const parsed = KonsultanOutputSchema.safeParse(input)

  if (!parsed.success) {
    throw new Error('Jawaban konsultan AI tidak lengkap. Coba lagi sebentar.')
  }

  const diagnosis = parsed.data.diagnosis.trim()
  const saran = parsed.data.saran
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .slice(0, 3)

  if (!diagnosis) {
    throw new Error('Konsultan AI belum memberi ringkasan analisis. Coba lagi.')
  }

  return { diagnosis, saran }
}
