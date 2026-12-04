import type { ContohResep } from '#/types/contoh-resep'

export const contohResep: ContohResep[] = [
  {
    nama: 'Croissant Mentega',
    jumlahPorsi: 10,
    hargaJual: 22000,
    targetMargin: 30,
    bahan: [
      {
        nama: 'Butter premium',
        dipakai: 500,
        hargaBeli: 120000,
        jumlahBeli: 1000,
      },
      { nama: 'Terigu', dipakai: 500, hargaBeli: 16000, jumlahBeli: 1000 },
      { nama: 'Gula', dipakai: 100, hargaBeli: 15000, jumlahBeli: 1000 },
      { nama: 'Susu cair', dipakai: 250, hargaBeli: 20000, jumlahBeli: 1000 },
      { nama: 'Telur', dipakai: 2, hargaBeli: 30000, jumlahBeli: 10 },
      { nama: 'Ragi', dipakai: 10, hargaBeli: 10000, jumlahBeli: 100 },
      { nama: 'Kemasan', dipakai: 10, hargaBeli: 20000, jumlahBeli: 10 },
    ],
    biayaLain: [
      { nama: 'Tenaga kerja', nominalPerPorsi: 8000 },
      { nama: 'Gas/listrik', nominalPerPorsi: 2050 },
    ],
    ringkasan: 'Untung tipis: dari Rp22.000 kamu cuma pegang Rp1.800.',
  },
  {
    nama: 'Es Kopi Susu',
    jumlahPorsi: 10,
    hargaJual: 12000,
    targetMargin: 30,
    bahan: [
      { nama: 'Kopi bubuk', dipakai: 100, hargaBeli: 50000, jumlahBeli: 1000 },
      { nama: 'Susu UHT', dipakai: 500, hargaBeli: 20000, jumlahBeli: 1000 },
      {
        nama: 'Susu kental manis',
        dipakai: 200,
        hargaBeli: 15000,
        jumlahBeli: 500,
      },
      { nama: 'Gula', dipakai: 100, hargaBeli: 15000, jumlahBeli: 1000 },
      { nama: 'Kemasan', dipakai: 10, hargaBeli: 20000, jumlahBeli: 10 },
    ],
    biayaLain: [
      { nama: 'Tenaga kerja', nominalPerPorsi: 3000 },
      { nama: 'Gas/listrik', nominalPerPorsi: 500 },
    ],
    ringkasan: 'Margin sehat: setiap Rp12.000 penjualan menyisakan Rp4.250.',
  },
]
