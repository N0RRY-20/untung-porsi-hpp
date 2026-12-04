import type { Unit } from '#/features/kalkulator/types'

export type ResepPayload = {
  nama: string
  jumlahPorsi: number
  hargaJual: number | null
  targetMargin: number
  bahan: Array<{
    nama: string
    dipakai: number
    satuanDipakai: Unit
    hargaBeli: number
    jumlahBeli: number
    satuanBeli: Unit
  }>
  biayaLain: Array<{
    nama: string
    nominalPerPorsi: number
  }>
}

export type ResepDetail = ResepPayload & {
  id: string
  dibuatPada: string
  diubahPada: string
}

export type ResepListItem = {
  id: string
  nama: string
  jumlahPorsi: number
  hargaJual: number | null
  targetMargin: number
  diubahPada: string
  hpp: number | null
  profit: number | null
  margin: number | null
  recommendedPrice: number | null
}

export type ResepComparison = {
  a: ResepListItem | null
  b: ResepListItem | null
}

export type SaveResepResult =
  | { ok: true; id: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string> }
