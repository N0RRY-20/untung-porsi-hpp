import { describe, expect, it } from 'vitest'
import {
  areUnitFamiliesCompatible,
  extractJsonFromText,
  normalizeStrictUnit,
  sanitizeKonsultanResult,
  sanitizeScanStrukResult,
  sanitizeSulapResepResult,
} from '#/features/ai/parse'

describe('extractJsonFromText', () => {
  it('mem-parse JSON murni dan markdown fence', () => {
    expect(extractJsonFromText('{"ok": true}')).toEqual({ ok: true })
    expect(
      extractJsonFromText(
        'Berikut hasilnya:\n```json\n{"items": [1, 2]}\n```\nSelesai.',
      ),
    ).toEqual({ items: [1, 2] })
  })

  it('mengekstrak JSON yang terapit teks nyasar dan menolak JSON rusak', () => {
    expect(extractJsonFromText('Catatan: {"a": 123} terima kasih')).toEqual({
      a: 123,
    })
    expect(() => extractJsonFromText('bukan json sama sekali')).toThrow()
    expect(() => extractJsonFromText('{rusak:')).toThrow()
  })
})

describe('normalizeStrictUnit & keluarga satuan', () => {
  it('menerima hanya 5 satuan resmi dan menolak satuan tak dikenal', () => {
    expect(normalizeStrictUnit('g')).toBe('g')
    expect(normalizeStrictUnit(' KG ')).toBe('kg')
    expect(normalizeStrictUnit('ml')).toBe('ml')
    expect(normalizeStrictUnit('L')).toBe('l')
    expect(normalizeStrictUnit('pcs')).toBe('pcs')

    expect(normalizeStrictUnit('bungkus')).toBeNull()
    expect(normalizeStrictUnit('sdm')).toBeNull()
    expect(normalizeStrictUnit('ikat')).toBeNull()
    expect(normalizeStrictUnit('pack')).toBeNull()
    expect(normalizeStrictUnit('botol')).toBeNull()
    expect(normalizeStrictUnit('')).toBeNull()
  })

  it('memeriksa kecocokan keluarga satuan', () => {
    expect(areUnitFamiliesCompatible('g', 'kg')).toBe(true)
    expect(areUnitFamiliesCompatible('ml', 'l')).toBe(true)
    expect(areUnitFamiliesCompatible('pcs', 'pcs')).toBe(true)
    expect(areUnitFamiliesCompatible('g', 'ml')).toBe(false)
    expect(areUnitFamiliesCompatible('pcs', 'g')).toBe(false)
  })
})

describe('sanitizeScanStrukResult (F7)', () => {
  it('memproses fixture struk 5 item, menolak satuan tak dikenal, mendeteksi duplikat dan harga 0', () => {
    const fixture = {
      items: [
        { nama: 'Butter Wijsman', harga: 165000, jumlah: 1, satuanTebak: 'kg' },
        { nama: 'Terigu Cakra', harga: 14000, jumlah: 1, satuanTebak: 'kg' },
        { nama: 'Terigu Cakra', harga: 14000, jumlah: 1, satuanTebak: 'kg' },
        { nama: 'Gula Pasir', harga: 0, jumlah: null, satuanTebak: null },
        {
          nama: 'Vanilla Essence',
          harga: 12000,
          jumlah: 1,
          satuanTebak: 'botol',
        },
      ],
      catatan: '1 baris bagian bawah agak buram',
    }

    const result = sanitizeScanStrukResult(fixture)

    expect(result.items).toHaveLength(4)
    expect(result.rejectedNotes).toHaveLength(1)
    expect(result.rejectedNotes[0]).toContain('Vanilla Essence')
    expect(result.rejectedNotes[0]).toContain('botol')

    expect(result.duplicateGroups).toHaveLength(1)
    expect(result.duplicateGroups[0]?.totalHarga).toBe(28000)
    expect(result.duplicateGroups[0]?.totalJumlah).toBe(2)

    const gula = result.items.find((item) => item.nama === 'Gula Pasir')
    expect(gula?.jumlahBeli).toBe('')
    expect(gula?.warning).toContain('Harga')

    expect(result.catatan).toBe('1 baris bagian bawah agak buram')
  })
})

describe('sanitizeSulapResepResult (F10)', () => {
  it('menerima draft croissant >= 6 bahan dan >= 3 biaya lain serta menolak beda keluarga satuan', () => {
    const fixture = {
      nama: 'Croissant Mentega',
      jumlahPorsi: 10,
      bahan: [
        {
          nama: 'Butter premium',
          dipakai: 500,
          satuanDipakai: 'g',
          hargaBeli: 120000,
          jumlahBeli: 1,
          satuanBeli: 'kg',
        },
        {
          nama: 'Terigu protein tinggi',
          dipakai: 500,
          satuanDipakai: 'g',
          hargaBeli: 16000,
          jumlahBeli: 1000,
          satuanBeli: 'g',
        },
        {
          nama: 'Gula pasir',
          dipakai: 100,
          satuanDipakai: 'g',
          hargaBeli: 17000,
          jumlahBeli: 1000,
          satuanBeli: 'g',
        },
        {
          nama: 'Susu cair',
          dipakai: 250,
          satuanDipakai: 'ml',
          hargaBeli: 21000,
          jumlahBeli: 1,
          satuanBeli: 'l',
        },
        {
          nama: 'Telur ayam',
          dipakai: 2,
          satuanDipakai: 'pcs',
          hargaBeli: 30000,
          jumlahBeli: 10,
          satuanBeli: 'pcs',
        },
        {
          nama: 'Ragi instan',
          dipakai: 10,
          satuanDipakai: 'g',
          hargaBeli: 10000,
          jumlahBeli: 100,
          satuanBeli: 'g',
        },
        {
          nama: 'Bahan satuan ngaco',
          dipakai: 100,
          satuanDipakai: 'g',
          hargaBeli: 10000,
          jumlahBeli: 1,
          satuanBeli: 'l',
        },
      ],
      biayaLain: [
        { nama: 'Tenaga kerja', nominalPerPorsi: 8000 },
        { nama: 'Gas/listrik', nominalPerPorsi: 2050 },
        { nama: 'Kemasan', nominalPerPorsi: 2000 },
      ],
      catatan: 'Estimasi awal',
    }

    const result = sanitizeSulapResepResult(fixture)
    expect(result.bahan).toHaveLength(6)
    expect(result.biayaLain).toHaveLength(3)
    expect(result.missingCoreCosts).toEqual([])
    expect(result.rejectedNotes).toHaveLength(1)
    expect(result.rejectedNotes[0]).toContain('Bahan satuan ngaco')
    expect(result.bahan.every((b) => b.isEstimate)).toBe(true)
  })
})

describe('sanitizeKonsultanResult (F13)', () => {
  it('membatasi saran maksimal 3 butir non-kosong', () => {
    const result = sanitizeKonsultanResult({
      diagnosis: '  Margin tipis karena tenaga kerja besar. ',
      saran: ['Saran 1', ' ', 'Saran 2', 'Saran 3', 'Saran 4'],
    })
    expect(result.diagnosis).toBe('Margin tipis karena tenaga kerja besar.')
    expect(result.saran).toEqual(['Saran 1', 'Saran 2', 'Saran 3'])
  })
})
