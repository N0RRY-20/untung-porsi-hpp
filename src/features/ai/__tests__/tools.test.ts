import { describe, expect, it, vi } from 'vitest'
import { ASISTEN_TOOL_DEFINITIONS } from '#/features/ai/tools/definitions'
import { createAsistenToolExecutors } from '#/features/ai/tools/executors'
import type { ResepRepository } from '#/features/ai/tools/executors'
import { contohCroissant, contohEsKopi } from '#/features/kalkulator/contoh'
import { calculate } from '#/features/kalkulator/hitung'
import { formToPayload } from '#/features/resep/mapping'
import type { ResepDetail } from '#/features/resep/types'
import { validateResepPayload } from '#/features/resep/validation'

function createInMemoryRepo(initial: ResepDetail[] = []): ResepRepository {
  const items = [...initial]
  let seq = 1

  return {
    listResep: () => [...items],
    getResep: (id) => items.find((item) => item.id === id) ?? null,
    createResep: (input) => {
      const validation = validateResepPayload(input)
      if (!validation.ok) return validation
      const id = `00000000-0000-4000-8000-${String(seq).padStart(12, '0')}`
      seq += 1
      const now = new Date().toISOString()
      items.push({
        ...validation.payload,
        id,
        dibuatPada: now,
        diubahPada: now,
      })
      return { ok: true, id }
    },
    updateResep: (id, input) => {
      const validation = validateResepPayload(input)
      if (!validation.ok) return validation
      const index = items.findIndex((item) => item.id === id)
      if (index === -1) return { ok: false, message: 'Resep tidak ditemukan.' }
      items[index] = {
        ...validation.payload,
        id,
        dibuatPada: items[index].dibuatPada,
        diubahPada: new Date().toISOString(),
      }
      return { ok: true, id }
    },
  }
}

describe('ASISTEN_TOOL_DEFINITIONS keamanan & konfirmasi', () => {
  it('tidak mengekspos hapus_resep atau backup dan mewajibkan approval untuk tool write', () => {
    const names = ASISTEN_TOOL_DEFINITIONS.map((tool) => tool.name)
    expect(names).not.toContain('hapus_resep')
    expect(names).not.toContain('export_backup')
    expect(names).not.toContain('import_backup')

    const writeTools = ASISTEN_TOOL_DEFINITIONS.filter((tool) =>
      ['simpan_resep', 'ubah_resep', 'muat_resep_ke_form'].includes(tool.name),
    )
    expect(writeTools).toHaveLength(3)
    for (const tool of writeTools) {
      expect(tool.needsApproval).toBe(true)
    }
  })
})

describe('createAsistenToolExecutors (F17)', () => {
  it('mengembalikan empty: true saat belum ada resep tersimpan', () => {
    const repo = createInMemoryRepo([])
    const executors = createAsistenToolExecutors(repo)
    const list = executors.daftar_resep()
    expect(list.empty).toBe(true)
    expect(list.items).toEqual([])
  })

  it('read tools menghasilkan angka yang persis sama dengan hitung.ts', () => {
    const repo = createInMemoryRepo([])
    const executors = createAsistenToolExecutors(repo)

    const croissantPayload = formToPayload(contohCroissant)
    const esKopiPayload = formToPayload(contohEsKopi)

    const savedA = executors.simpan_resep(croissantPayload)
    const savedB = executors.simpan_resep(esKopiPayload)
    expect(savedA.ok).toBe(true)
    expect(savedB.ok).toBe(true)
    if (!savedA.ok || !savedB.ok) return

    const list = executors.daftar_resep()
    expect(list.empty).toBe(false)
    expect(list.count).toBe(2)

    const expectedCroissant = calculate(contohCroissant)
    const expectedEsKopi = calculate(contohEsKopi)

    const itemA = list.items.find((item) => item.id === savedA.id)
    expect(itemA?.hpp).toBe(expectedCroissant.hpp)
    expect(itemA?.profit).toBe(expectedCroissant.profit)
    expect(itemA?.margin).toBe(expectedCroissant.margin)

    const detail = executors.detail_resep({ id: savedA.id })
    expect(detail.ok).toBe(true)
    if (detail.ok) {
      expect(detail.ringkasan.hpp).toBe(expectedCroissant.hpp)
      expect(detail.totalBiayaBahan).toBe(expectedCroissant.totalIngredients)
    }

    const calcTool = executors.hitung_kalkulator(croissantPayload)
    expect(calcTool.ok).toBe(true)
    expect(calcTool.hpp).toBe(expectedCroissant.hpp)
    expect(calcTool.untungPerPorsi).toBe(expectedCroissant.profit)
    expect(calcTool.saranHargaJual).toBe(expectedCroissant.recommendedPrice)

    const comparison = executors.bandingkan_resep({
      idA: savedA.id,
      idB: savedB.id,
    })
    expect(comparison.ok).toBe(true)
    if (comparison.ok) {
      expect(comparison.selisih.hpp).toBe(
        (expectedCroissant.hpp ?? 0) - (expectedEsKopi.hpp ?? 0),
      )
    }

    const searched = executors.cari_resep({ query: 'kopi' })
    expect(searched.count).toBe(1)
    expect(searched.items[0]?.nama).toBe('Es Kopi Susu')

    const share = executors.ringkasan_share({ id: savedA.id })
    expect(share.ok).toBe(true)
    if (share.ok) {
      expect(share.teks).toContain('Croissant Mentega')
    }
  })

  it('write tools menolak payload invalid via validateResepPayload dan mengizinkan update valid', () => {
    const onOpenInCalculator = vi.fn()
    const repo = createInMemoryRepo([])
    const executors = createAsistenToolExecutors(repo, { onOpenInCalculator })

    const invalidSave = executors.simpan_resep({
      nama: '',
      jumlahPorsi: 0,
      hargaJual: null,
      targetMargin: 30,
      bahan: [],
      biayaLain: [],
    })
    expect(invalidSave.ok).toBe(false)

    const validPayload = formToPayload(contohEsKopi)
    const saved = executors.simpan_resep(validPayload)
    expect(saved.ok).toBe(true)
    if (!saved.ok) return

    const updatedInvalid = executors.ubah_resep({
      id: saved.id,
      payload: { ...validPayload, targetMargin: 100 },
    })
    expect(updatedInvalid.ok).toBe(false)

    const updatedValid = executors.ubah_resep({
      id: saved.id,
      payload: { ...validPayload, nama: 'Es Kopi Susu Gula Aren' },
    })
    expect(updatedValid.ok).toBe(true)
    expect(repo.getResep(saved.id)?.nama).toBe('Es Kopi Susu Gula Aren')

    const openOk = executors.muat_resep_ke_form({ id: saved.id })
    expect(openOk.ok).toBe(true)
    expect(onOpenInCalculator).toHaveBeenCalledWith(saved.id)
  })
})
