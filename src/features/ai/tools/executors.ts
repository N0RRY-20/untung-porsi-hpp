import { calculate } from '#/features/kalkulator/hitung'
import type { CalculatorForm } from '#/features/kalkulator/types'
import { resepToForm } from '#/features/resep/mapping'
import {
  createResep,
  getResep,
  listResep,
  updateResep,
} from '#/features/resep/storage'
import { compareResepDetails, summarizeResep } from '#/features/resep/summary'
import type {
  ResepDetail,
  ResepPayload,
  SaveResepResult,
} from '#/features/resep/types'
import { validateResepPayload } from '#/features/resep/validation'
import { buildRingkasan, getStatusMargin } from '#/features/share/ringkasan'

export type ResepRepository = {
  listResep: () => ResepDetail[]
  getResep: (id: string) => ResepDetail | null
  createResep: (input: unknown) => SaveResepResult
  updateResep: (id: string, input: unknown) => SaveResepResult
}

const defaultRepository: ResepRepository = {
  listResep,
  getResep,
  createResep,
  updateResep,
}

export type HitungKalkulatorInput = {
  nama?: string
  jumlahPorsi: number
  bahan: ResepPayload['bahan']
  biayaLain?: ResepPayload['biayaLain']
  hargaJual?: number | null
  targetMargin?: number
}

function toCalculatorForm(input: HitungKalkulatorInput): CalculatorForm {
  return {
    recipeName: input.nama ?? '',
    servings: Number.isFinite(input.jumlahPorsi)
      ? String(input.jumlahPorsi)
      : '',
    ingredients: input.bahan.map((item, index) => ({
      id: `tool-bahan-${index + 1}`,
      name: item.nama,
      usedAmount: Number.isFinite(item.dipakai) ? String(item.dipakai) : '',
      usedUnit: item.satuanDipakai,
      purchasePrice: Number.isFinite(item.hargaBeli)
        ? String(item.hargaBeli)
        : '',
      purchaseAmount: Number.isFinite(item.jumlahBeli)
        ? String(item.jumlahBeli)
        : '',
      purchaseUnit: item.satuanBeli,
    })),
    otherCosts: (input.biayaLain ?? []).map((item, index) => ({
      id: `tool-biaya-${index + 1}`,
      name: item.nama,
      amountPerServing: Number.isFinite(item.nominalPerPorsi)
        ? String(item.nominalPerPorsi)
        : '',
    })),
    salePrice:
      input.hargaJual !== undefined &&
      input.hargaJual !== null &&
      Number.isFinite(input.hargaJual)
        ? String(input.hargaJual)
        : '',
    targetMargin:
      input.targetMargin !== undefined && Number.isFinite(input.targetMargin)
        ? String(input.targetMargin)
        : '30',
  }
}

export function createAsistenToolExecutors(
  repo: ResepRepository = defaultRepository,
  options: { onOpenInCalculator?: (id: string) => void } = {},
) {
  return {
    daftar_resep: () => {
      const items = repo.listResep().map(summarizeResep)
      if (items.length === 0) {
        return {
          empty: true,
          count: 0,
          items: [],
          message: 'Belum ada resep tersimpan di browser pengguna.',
        }
      }
      return {
        empty: false,
        count: items.length,
        items,
      }
    },

    detail_resep: ({ id }: { id: string }) => {
      const detail = repo.getResep(id)
      if (!detail) {
        return {
          ok: false as const,
          message: 'Resep tidak ditemukan.',
        }
      }
      const calc = calculate(resepToForm(detail))
      const summary = summarizeResep(detail)
      const status =
        calc.profit !== null && calc.margin !== null
          ? getStatusMargin(calc.profit, calc.margin)
          : null

      return {
        ok: true as const,
        resep: detail,
        ringkasan: summary,
        status: status?.label ?? null,
        totalBiayaBahan: calc.totalIngredients,
        totalBiayaLainPerPorsi: calc.totalOtherPerServing,
        breakdownBahan: calc.ingredients.map((item) => ({
          nama: item.name,
          biayaTotal: item.cost,
          biayaPerPorsi:
            item.cost !== null ? item.cost / detail.jumlahPorsi : null,
          hargaSatuan: item.unitPrice,
          satuanDipakai: item.usedUnit,
        })),
      }
    },

    hitung_kalkulator: (input: HitungKalkulatorInput) => {
      const calc = calculate(toCalculatorForm(input))
      const errors: string[] = []
      if (calc.servingsError) errors.push(calc.servingsError)
      if (calc.salePriceError) errors.push(calc.salePriceError)
      if (calc.targetMarginError) errors.push(calc.targetMarginError)
      for (const ing of calc.ingredients) {
        for (const err of ing.errors) {
          errors.push(`${ing.name || 'Bahan'}: ${err}`)
        }
      }
      for (const cost of calc.otherCosts) {
        for (const err of cost.errors) {
          errors.push(`${cost.name || 'Biaya lain'}: ${err}`)
        }
      }

      const status =
        calc.profit !== null && calc.margin !== null
          ? getStatusMargin(calc.profit, calc.margin)
          : null

      return {
        ok: errors.length === 0 && calc.hpp !== null,
        hpp: calc.hpp,
        totalBiayaBahan: calc.totalIngredients,
        totalBiayaLainPerPorsi: calc.totalOtherPerServing,
        hargaJual: calc.salePrice,
        untungPerPorsi: calc.profit,
        marginPersen: calc.margin,
        targetMarginPersen: calc.targetMargin,
        saranHargaJual: calc.recommendedPrice,
        status: status?.label ?? null,
        breakdownBahan: calc.ingredients.map((item) => ({
          nama: item.name,
          biayaTotal: item.cost,
          hargaSatuan: item.unitPrice,
          satuanDipakai: item.usedUnit,
        })),
        errors,
      }
    },

    bandingkan_resep: ({ idA, idB }: { idA: string; idB: string }) => {
      const comparison = compareResepDetails(
        repo.getResep(idA),
        repo.getResep(idB),
      )
      if (!comparison.a || !comparison.b) {
        return {
          ok: false as const,
          message: 'Salah satu atau kedua resep tidak ditemukan.',
        }
      }

      const { a, b } = comparison
      return {
        ok: true as const,
        a,
        b,
        selisih: {
          hpp: a.hpp !== null && b.hpp !== null ? a.hpp - b.hpp : null,
          untungPerPorsi:
            a.profit !== null && b.profit !== null ? a.profit - b.profit : null,
          marginPersen:
            a.margin !== null && b.margin !== null ? a.margin - b.margin : null,
        },
      }
    },

    ringkasan_share: ({ id }: { id: string }) => {
      const detail = repo.getResep(id)
      if (!detail) {
        return {
          ok: false as const,
          message: 'Resep tidak ditemukan.',
        }
      }
      const summary = summarizeResep(detail)
      if (
        summary.hpp === null ||
        summary.hargaJual === null ||
        summary.profit === null ||
        summary.margin === null
      ) {
        return {
          ok: false as const,
          message:
            'Resep ini belum memiliki harga jual atau hitungan HPP belum lengkap untuk dibuat ringkasan.',
        }
      }
      const teks = buildRingkasan({
        recipeName: detail.nama,
        servings: String(detail.jumlahPorsi),
        hpp: summary.hpp,
        salePrice: summary.hargaJual,
        profit: summary.profit,
        margin: summary.margin,
        targetMargin: detail.targetMargin,
        recommendedPrice: summary.recommendedPrice,
      })
      return {
        ok: true as const,
        nama: detail.nama,
        teks,
      }
    },

    cari_resep: ({ query }: { query: string }) => {
      const keyword = query.trim().toLowerCase()
      const all = repo.listResep()
      const matched = keyword
        ? all.filter((item) => item.nama.toLowerCase().includes(keyword))
        : all
      const items = matched.map(summarizeResep)
      return {
        count: items.length,
        items,
      }
    },

    simpan_resep: (input: unknown) => {
      const validation = validateResepPayload(input)
      if (!validation.ok) {
        return {
          ok: false as const,
          message: validation.message,
          fieldErrors: validation.fieldErrors ?? {},
        }
      }
      const saved = repo.createResep(validation.payload)
      if (!saved.ok) {
        return {
          ok: false as const,
          message: saved.message,
          fieldErrors: saved.fieldErrors ?? {},
        }
      }
      const created = repo.getResep(saved.id)
      return {
        ok: true as const,
        id: saved.id,
        ringkasan: created ? summarizeResep(created) : null,
      }
    },

    ubah_resep: ({ id, payload }: { id: string; payload: unknown }) => {
      const existing = repo.getResep(id)
      if (!existing) {
        return {
          ok: false as const,
          message: 'Resep yang ingin diubah tidak ditemukan.',
        }
      }
      const validation = validateResepPayload(payload)
      if (!validation.ok) {
        return {
          ok: false as const,
          message: validation.message,
          fieldErrors: validation.fieldErrors ?? {},
        }
      }
      const updated = repo.updateResep(id, validation.payload)
      if (!updated.ok) {
        return {
          ok: false as const,
          message: updated.message,
          fieldErrors: updated.fieldErrors ?? {},
        }
      }
      const latest = repo.getResep(id)
      return {
        ok: true as const,
        id,
        ringkasan: latest ? summarizeResep(latest) : null,
      }
    },

    muat_resep_ke_form: ({ id }: { id: string }) => {
      const detail = repo.getResep(id)
      if (!detail) {
        return {
          ok: false as const,
          message: 'Resep tidak ditemukan.',
        }
      }
      options.onOpenInCalculator?.(id)
      return {
        ok: true as const,
        id,
        nama: detail.nama,
      }
    },
  }
}
