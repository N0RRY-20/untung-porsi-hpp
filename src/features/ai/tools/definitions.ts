import { toolDefinition } from '@tanstack/ai'
import { z } from 'zod'

const UnitSchema = z.enum(['g', 'kg', 'ml', 'l', 'pcs'])

export const ResepBahanToolSchema = z.object({
  nama: z.string().meta({ description: 'Nama bahan' }),
  dipakai: z
    .number()
    .meta({ description: 'Jumlah bahan yang dipakai dalam resep' }),
  satuanDipakai: UnitSchema.meta({
    description: 'Satuan pemakaian: g, kg, ml, l, atau pcs',
  }),
  hargaBeli: z
    .number()
    .meta({ description: 'Harga beli total saat membeli bahan (Rupiah)' }),
  jumlahBeli: z
    .number()
    .meta({ description: 'Jumlah/ukuran kemasan saat membeli bahan' }),
  satuanBeli: UnitSchema.meta({
    description: 'Satuan pembelian: g, kg, ml, l, atau pcs',
  }),
})

export const ResepBiayaLainToolSchema = z.object({
  nama: z
    .string()
    .meta({ description: 'Nama biaya lain (mis. Tenaga kerja, Gas, Kemasan)' }),
  nominalPerPorsi: z
    .number()
    .meta({ description: 'Nominal biaya per 1 porsi (Rupiah)' }),
})

export const ResepPayloadToolSchema = z.object({
  nama: z.string().meta({ description: 'Nama resep' }),
  jumlahPorsi: z
    .number()
    .meta({ description: 'Jumlah porsi yang dihasilkan dalam 1 batch' }),
  hargaJual: z.number().nullable().meta({
    description: 'Harga jual per porsi (Rupiah), atau null jika belum ada',
  }),
  targetMargin: z
    .number()
    .meta({ description: 'Target margin keuntungan dalam persen (0-99)' }),
  bahan: z.array(ResepBahanToolSchema),
  biayaLain: z.array(ResepBiayaLainToolSchema),
})

export const daftarResepDef = toolDefinition({
  name: 'daftar_resep',
  description:
    'Mengambil daftar semua resep yang tersimpan beserta HPP, harga jual, untung per porsi, margin %, dan saran harga dari perhitungan lokal.',
  inputSchema: z.object({}),
})

export const detailResepDef = toolDefinition({
  name: 'detail_resep',
  description:
    'Mengambil detail lengkap satu resep tersimpan berdasarkan id, termasuk daftar bahan, biaya lain, dan breakdown biaya per bahan.',
  inputSchema: z.object({
    id: z
      .string()
      .meta({ description: 'ID resep yang ingin dilihat detailnya' }),
  }),
})

export const hitungKalkulatorDef = toolDefinition({
  name: 'hitung_kalkulator',
  description:
    'Menghitung HPP, biaya bahan, biaya lain, untung, margin, dan saran harga jual secara deterministik menggunakan rumus aplikasi. Gunakan ini untuk semua perhitungan angka.',
  inputSchema: z.object({
    nama: z.string().optional().meta({ description: 'Nama resep (opsional)' }),
    jumlahPorsi: z
      .number()
      .meta({ description: 'Jumlah porsi (bilangan bulat > 0)' }),
    bahan: z.array(ResepBahanToolSchema),
    biayaLain: z.array(ResepBiayaLainToolSchema).optional(),
    hargaJual: z.number().nullable().optional(),
    targetMargin: z.number().optional(),
  }),
})

export const bandingkanResepDef = toolDefinition({
  name: 'bandingkan_resep',
  description:
    'Membandingkan dua resep tersimpan berdasarkan ID untuk melihat selisih HPP, untung per porsi, dan margin.',
  inputSchema: z.object({
    idA: z.string().meta({ description: 'ID resep pertama' }),
    idB: z.string().meta({ description: 'ID resep kedua' }),
  }),
})

export const ringkasanShareDef = toolDefinition({
  name: 'ringkasan_share',
  description:
    'Membuat teks ringkasan resep yang siap dibagikan dari data resep tersimpan.',
  inputSchema: z.object({
    id: z
      .string()
      .meta({ description: 'ID resep yang akan dibuat ringkasannya' }),
  }),
})

export const cariResepDef = toolDefinition({
  name: 'cari_resep',
  description: 'Mencari resep tersimpan berdasarkan kata kunci nama resep.',
  inputSchema: z.object({
    query: z
      .string()
      .meta({ description: 'Kata kunci nama resep yang dicari' }),
  }),
})

export const simpanResepDef = toolDefinition({
  name: 'simpan_resep',
  description:
    'Menyimpan resep baru ke penyimpanan resep pengguna. Memerlukan persetujuan pengguna sebelum dieksekusi.',
  inputSchema: ResepPayloadToolSchema,
  needsApproval: true,
})

export const ubahResepDef = toolDefinition({
  name: 'ubah_resep',
  description:
    'Mengubah resep yang sudah tersimpan berdasarkan ID dengan data baru yang lengkap. Memerlukan persetujuan pengguna sebelum dieksekusi.',
  inputSchema: z.object({
    id: z.string().meta({ description: 'ID resep yang akan diubah' }),
    payload: ResepPayloadToolSchema,
  }),
  needsApproval: true,
})

export const muatResepKeFormDef = toolDefinition({
  name: 'muat_resep_ke_form',
  description:
    'Membuka resep tersimpan tertentu ke halaman kalkulator. Memerlukan persetujuan pengguna sebelum dieksekusi.',
  inputSchema: z.object({
    id: z
      .string()
      .meta({ description: 'ID resep yang akan dibuka di kalkulator' }),
  }),
  needsApproval: true,
})

/**
 * Daftar lengkap tool yang diizinkan untuk Asisten Chat (F17).
 * Sengaja TIDAK menyertakan `hapus_resep` maupun import/export backup.
 */
export const ASISTEN_TOOL_DEFINITIONS = [
  daftarResepDef,
  detailResepDef,
  hitungKalkulatorDef,
  bandingkanResepDef,
  ringkasanShareDef,
  cariResepDef,
  simpanResepDef,
  ubahResepDef,
  muatResepKeFormDef,
]
