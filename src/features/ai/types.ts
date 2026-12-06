import type { Unit } from '#/features/kalkulator/types'
import type { AllowedGeminiModel } from './models'

export type AiStoredConfig = {
  provider: 'gemini'
  apiKey: string
  textModel: AllowedGeminiModel
  visionModel: AllowedGeminiModel | null
}

export type UsulanBahanItem = {
  id: string
  selected: boolean
  nama: string
  dipakai: string
  satuanDipakai: Unit
  hargaBeli: string
  jumlahBeli: string
  satuanBeli: Unit
  warning?: string
  isEstimate?: boolean
}

export type UsulanBiayaLainItem = {
  id: string
  selected: boolean
  nama: string
  nominalPerPorsi: string
  warning?: string
  isEstimate?: boolean
}

export type DuplicateBahanGroup = {
  normalizedName: string
  displayName: string
  itemIds: string[]
  totalHarga: number
  totalJumlah: number | null
  satuan: Unit | null
}

export type SanitizedScanStrukResult = {
  items: UsulanBahanItem[]
  duplicateGroups: DuplicateBahanGroup[]
  rejectedNotes: string[]
  catatan: string | null
}

export type SanitizedSulapResepResult = {
  nama: string
  jumlahPorsi: string
  bahan: UsulanBahanItem[]
  biayaLain: UsulanBiayaLainItem[]
  rejectedNotes: string[]
  missingCoreCosts: string[]
  catatan: string | null
}

export type SanitizedKonsultanResult = {
  diagnosis: string
  saran: string[]
}

export type KonsultanBreakdownInput = {
  namaResep: string
  jumlahPorsi: number
  hpp: number
  totalBahan: number
  totalBiayaLainPerPorsi: number
  hargaJual: number | null
  untung: number | null
  margin: number | null
  targetMargin: number | null
  saranHarga: number | null
  statusLabel: string | null
  bahanTerurutDesc: Array<{
    nama: string
    biayaTotal: number
    biayaPerPorsi: number
  }>
  biayaLain: Array<{
    nama: string
    nominalPerPorsi: number
  }>
}

export type AiErrorPayload = {
  error: {
    code: string
    message: string
  }
}
