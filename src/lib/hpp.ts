import type { BahanContoh, BiayaLainContoh } from '#/types/contoh-resep'
import type { HasilHpp } from '#/types/hpp'

export function hitungHpp(
  bahan: BahanContoh[],
  biayaLain: BiayaLainContoh[],
  jumlahPorsi: number,
  hargaJual: number,
): HasilHpp {
  const totalBiayaBahan = bahan.reduce(
    (total, item) => total + (item.dipakai / item.jumlahBeli) * item.hargaBeli,
    0,
  )
  const biayaLainPerPorsi = biayaLain.reduce(
    (total, biaya) => total + biaya.nominalPerPorsi,
    0,
  )
  const hppPerPorsi = totalBiayaBahan / jumlahPorsi + biayaLainPerPorsi
  const untungPerPorsi = hargaJual - hppPerPorsi

  return {
    hppPerPorsi,
    untungPerPorsi,
    marginPersen: hargaJual === 0 ? 0 : (untungPerPorsi / hargaJual) * 100,
  }
}
