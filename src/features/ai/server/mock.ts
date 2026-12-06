import { EventType } from '@tanstack/ai'
import type { StreamChunk } from '@tanstack/ai'
import { formatMargin, formatRupiah } from '#/features/kalkulator/format'
import type {
  ActionRequest,
  KonsultanOutput,
  PingOutput,
  ScanStrukOutput,
  SulapResepOutput,
} from '../schemas'

export function isAiMockEnabled(): boolean {
  return process.env.AI_MOCK === '1'
}

export function checkMockAuthError(
  apiKey: string,
): { status: number; code: string; message: string } | null {
  if (apiKey === 'MOCK_INVALID_KEY') {
    return {
      status: 401,
      code: 'INVALID_API_KEY',
      message: 'Kunci API Gemini ditolak (simulasi).',
    }
  }
  if (apiKey === 'MOCK_QUOTA_KEY') {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      message: 'Kuota Gemini habis (simulasi).',
    }
  }
  return null
}

export function buildMockActionResponse(
  request: ActionRequest,
): PingOutput | ScanStrukOutput | SulapResepOutput | KonsultanOutput {
  switch (request.action) {
    case 'ping':
      return {
        ok: true,
        reply: 'Koneksi aktif (mode simulasi).',
      }

    case 'scan-struk':
      return {
        items: [
          {
            nama: 'Butter Wijsman 1kg',
            harga: 165000,
            jumlah: 1,
            satuanTebak: 'kg',
          },
          {
            nama: 'Terigu Cakra 1kg',
            harga: 14000,
            jumlah: 1,
            satuanTebak: 'kg',
          },
          {
            nama: 'Gula Pasir 1kg',
            harga: 17500,
            jumlah: 1,
            satuanTebak: 'kg',
          },
          {
            nama: 'Susu UHT 1L',
            harga: 21000,
            jumlah: 1,
            satuanTebak: 'l',
          },
          {
            nama: 'Telur Ayam 10 pcs',
            harga: 28000,
            jumlah: 10,
            satuanTebak: 'pcs',
          },
        ],
        catatan: 'Hasil pembacaan simulasi struk belanja (AI_MOCK=1).',
      }

    case 'sulap-resep': {
      const porsi = request.jumlahPorsi
      const lowerName = request.namaResep.toLowerCase()
      if (lowerName.includes('kopi')) {
        return {
          nama: request.namaResep,
          jumlahPorsi: porsi,
          bahan: [
            {
              nama: 'Biji kopi espresso',
              dipakai: 18 * porsi,
              satuanDipakai: 'g',
              hargaBeli: 180000,
              jumlahBeli: 1000,
              satuanBeli: 'g',
            },
            {
              nama: 'Susu UHT full cream',
              dipakai: 120 * porsi,
              satuanDipakai: 'ml',
              hargaBeli: 21000,
              jumlahBeli: 1000,
              satuanBeli: 'ml',
            },
            {
              nama: 'Gula aren cair',
              dipakai: 25 * porsi,
              satuanDipakai: 'ml',
              hargaBeli: 32000,
              jumlahBeli: 1000,
              satuanBeli: 'ml',
            },
            {
              nama: 'Es batu kristal',
              dipakai: 100 * porsi,
              satuanDipakai: 'g',
              hargaBeli: 10000,
              jumlahBeli: 5000,
              satuanBeli: 'g',
            },
            {
              nama: 'Susu kental manis',
              dipakai: 15 * porsi,
              satuanDipakai: 'g',
              hargaBeli: 15000,
              jumlahBeli: 500,
              satuanBeli: 'g',
            },
            {
              nama: 'Air mineral',
              dipakai: 40 * porsi,
              satuanDipakai: 'ml',
              hargaBeli: 6000,
              jumlahBeli: 1500,
              satuanBeli: 'ml',
            },
          ],
          biayaLain: [
            { nama: 'Tenaga kerja', nominalPerPorsi: 2500 },
            { nama: 'Listrik & air', nominalPerPorsi: 500 },
            { nama: 'Kemasan cup & sedotan', nominalPerPorsi: 1500 },
          ],
          catatan:
            'Draft simulasi (AI_MOCK=1). Sesuaikan takaran dan harga belanjamu.',
        }
      }

      return {
        nama: request.namaResep,
        jumlahPorsi: porsi,
        bahan: [
          {
            nama: 'Tepung terigu protein tinggi',
            dipakai: 50 * porsi,
            satuanDipakai: 'g',
            hargaBeli: 16000,
            jumlahBeli: 1000,
            satuanBeli: 'g',
          },
          {
            nama: 'Mentega / butter',
            dipakai: 45 * porsi,
            satuanDipakai: 'g',
            hargaBeli: 120000,
            jumlahBeli: 1000,
            satuanBeli: 'g',
          },
          {
            nama: 'Gula pasir',
            dipakai: 10 * porsi,
            satuanDipakai: 'g',
            hargaBeli: 17000,
            jumlahBeli: 1000,
            satuanBeli: 'g',
          },
          {
            nama: 'Susu cair full cream',
            dipakai: 25 * porsi,
            satuanDipakai: 'ml',
            hargaBeli: 21000,
            jumlahBeli: 1000,
            satuanBeli: 'ml',
          },
          {
            nama: 'Telur ayam',
            dipakai: Math.max(1, Math.round(porsi / 5)),
            satuanDipakai: 'pcs',
            hargaBeli: 30000,
            jumlahBeli: 10,
            satuanBeli: 'pcs',
          },
          {
            nama: 'Ragi instan',
            dipakai: porsi,
            satuanDipakai: 'g',
            hargaBeli: 10000,
            jumlahBeli: 100,
            satuanBeli: 'g',
          },
        ],
        biayaLain: [
          { nama: 'Tenaga kerja', nominalPerPorsi: 6000 },
          { nama: 'Gas/listrik oven', nominalPerPorsi: 1500 },
          { nama: 'Kemasan kotak/plastik', nominalPerPorsi: 2000 },
        ],
        catatan:
          'Draft simulasi (AI_MOCK=1). Ganti dengan harga belanjamu yang asli.',
      }
    }

    case 'konsultan': {
      const b = request.breakdown
      const topIngredient = b.bahanTerurutDesc.at(0)
      const topOther = [...b.biayaLain]
        .sort((a, c) => c.nominalPerPorsi - a.nominalPerPorsi)
        .at(0)

      const topIngredientPerServing = topIngredient?.biayaPerPorsi ?? 0
      const topOtherPerServing = topOther?.nominalPerPorsi ?? 0

      const mainDriver =
        topOther && topOtherPerServing >= topIngredientPerServing
          ? `${topOther.nama} (${formatRupiah(topOtherPerServing)}/porsi)`
          : topIngredient
            ? `${topIngredient.nama} (${formatRupiah(topIngredientPerServing)}/porsi)`
            : `total bahan (${formatRupiah(b.totalBahan)} untuk ${b.jumlahPorsi} porsi)`

      const marginInfo =
        b.margin !== null && b.untung !== null
          ? `Margin saat ini ${formatMargin(b.margin)} dengan untung ${formatRupiah(b.untung)}/porsi dari HPP ${formatRupiah(b.hpp)}.`
          : `Modal per porsi (HPP) saat ini ${formatRupiah(b.hpp)} dan harga jual belum ditentukan.`

      const diagnosis = `Untuk ${b.namaResep}, pendorong biaya terbesar datang dari ${mainDriver}. ${marginInfo}`

      const saran: string[] = []
      if (b.saranHarga !== null) {
        saran.push(
          `Pertimbangkan pasang atau naikkan harga jual mendekati ${formatRupiah(b.saranHarga)} untuk mengejar target margin.`,
        )
      }
      if (topIngredient) {
        saran.push(
          `Cek peluang belanja grosir atau alternatif merek untuk ${topIngredient.nama} karena menyumbang ${formatRupiah(topIngredient.biayaPerPorsi)} per porsi.`,
        )
      }
      if (topOther) {
        saran.push(
          `Evaluasi efisiensi ${topOther.nama} (${formatRupiah(topOther.nominalPerPorsi)}/porsi), misalnya dengan menambah kapasitas produksi per batch.`,
        )
      }
      if (saran.length === 0) {
        saran.push(
          'Isi harga jual dan bandingkan dengan saran harga agar posisi untung lebih terlihat.',
        )
      }

      return {
        diagnosis,
        saran: saran.slice(0, 3),
      }
    }
  }
}

export async function* createMockChatStream(options: {
  threadId: string
  runId: string
}): AsyncGenerator<StreamChunk> {
  const messageId = `mock-msg-${Date.now()}`
  yield {
    type: EventType.RUN_STARTED,
    threadId: options.threadId,
    runId: options.runId,
    timestamp: Date.now(),
  }
  yield {
    type: EventType.TEXT_MESSAGE_START,
    messageId,
    role: 'assistant',
    timestamp: Date.now(),
  }
  yield {
    type: EventType.TEXT_MESSAGE_CONTENT,
    messageId,
    delta:
      'Halo! Ini respons simulasi Asisten UntungPorsi (AI_MOCK=1). Masukkan kunci API Gemini asli untuk tanya jawab langsung dengan resep tersimpanmu.',
    timestamp: Date.now(),
  }
  yield {
    type: EventType.TEXT_MESSAGE_END,
    messageId,
    timestamp: Date.now(),
  }
  yield {
    type: EventType.RUN_FINISHED,
    threadId: options.threadId,
    runId: options.runId,
    finishReason: 'stop',
    timestamp: Date.now(),
  }
}
