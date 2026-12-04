export type BahanContoh = {
  nama: string
  dipakai: number
  hargaBeli: number
  jumlahBeli: number
}

export type BiayaLainContoh = {
  nama: string
  nominalPerPorsi: number
}

export type ContohResep = {
  nama: string
  jumlahPorsi: number
  hargaJual: number
  targetMargin: number
  bahan: BahanContoh[]
  biayaLain: BiayaLainContoh[]
  ringkasan: string
}
