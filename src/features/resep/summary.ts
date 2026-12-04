import { calculate } from '#/features/kalkulator/hitung'
import { resepToForm } from './mapping'
import type { ResepComparison, ResepDetail, ResepListItem } from './types'

export function summarizeResep(detail: ResepDetail): ResepListItem {
  const result = calculate(resepToForm(detail))
  return {
    id: detail.id,
    nama: detail.nama,
    jumlahPorsi: detail.jumlahPorsi,
    hargaJual: detail.hargaJual,
    targetMargin: detail.targetMargin,
    diubahPada: detail.diubahPada,
    hpp: result.hpp,
    profit: result.profit,
    margin: result.margin,
    recommendedPrice: result.recommendedPrice,
  }
}

export function compareResepDetails(
  a: ResepDetail | null,
  b: ResepDetail | null,
): ResepComparison {
  return {
    a: a ? summarizeResep(a) : null,
    b: b ? summarizeResep(b) : null,
  }
}
