import { z } from 'zod'

/**
 * Schema output model untuk `@tanstack/ai` `outputSchema`.
 * Sengaja dibuat datar (hanya object, array, primitif, nullable) tanpa union/record/transform
 * agar kompatibel penuh dengan konverter `responseSchema` Gemini.
 */
export const PingOutputSchema = z.object({
  ok: z.boolean(),
  reply: z.string(),
})

export const ScanStrukOutputSchema = z.object({
  items: z.array(
    z.object({
      nama: z.string(),
      harga: z.number().nullable(),
      jumlah: z.number().nullable(),
      satuanTebak: z.string().nullable(),
    }),
  ),
  catatan: z.string().nullable(),
})

export const SulapResepOutputSchema = z.object({
  nama: z.string(),
  jumlahPorsi: z.number(),
  bahan: z.array(
    z.object({
      nama: z.string(),
      dipakai: z.number(),
      satuanDipakai: z.string(),
      hargaBeli: z.number(),
      jumlahBeli: z.number(),
      satuanBeli: z.string(),
    }),
  ),
  biayaLain: z.array(
    z.object({
      nama: z.string(),
      nominalPerPorsi: z.number(),
    }),
  ),
  catatan: z.string().nullable(),
})

export const KonsultanOutputSchema = z.object({
  diagnosis: z.string(),
  saran: z.array(z.string()),
})

export const KonsultanBreakdownSchema = z.object({
  namaResep: z.string().trim().min(1).max(150),
  jumlahPorsi: z.number().int().min(1).max(100_000),
  hpp: z.number().finite().min(0),
  totalBahan: z.number().finite().min(0),
  totalBiayaLainPerPorsi: z.number().finite().min(0),
  hargaJual: z.number().finite().positive().nullable(),
  untung: z.number().finite().nullable(),
  margin: z.number().finite().nullable(),
  targetMargin: z.number().finite().min(0).max(99.99).nullable(),
  saranHarga: z.number().finite().positive().nullable(),
  statusLabel: z.string().max(60).nullable(),
  bahanTerurutDesc: z
    .array(
      z.object({
        nama: z.string().trim().min(1).max(120),
        biayaTotal: z.number().finite().min(0),
        biayaPerPorsi: z.number().finite().min(0),
      }),
    )
    .max(100),
  biayaLain: z
    .array(
      z.object({
        nama: z.string().trim().min(1).max(120),
        nominalPerPorsi: z.number().finite().min(0),
      }),
    )
    .max(50),
})

export const ActionRequestSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('ping'),
    model: z.string().optional(),
  }),
  z.object({
    action: z.literal('scan-struk'),
    model: z.string().optional(),
    imageBase64: z.string().min(1).max(4_500_000),
    mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  }),
  z.object({
    action: z.literal('sulap-resep'),
    model: z.string().optional(),
    namaResep: z.string().trim().min(1).max(120),
    jumlahPorsi: z.number().int().min(1).max(10_000),
  }),
  z.object({
    action: z.literal('konsultan'),
    model: z.string().optional(),
    breakdown: KonsultanBreakdownSchema,
  }),
])

export type PingOutput = z.infer<typeof PingOutputSchema>
export type ScanStrukOutput = z.infer<typeof ScanStrukOutputSchema>
export type SulapResepOutput = z.infer<typeof SulapResepOutputSchema>
export type KonsultanOutput = z.infer<typeof KonsultanOutputSchema>
export type ActionRequest = z.infer<typeof ActionRequestSchema>
