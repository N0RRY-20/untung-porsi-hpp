import type { CalculatorForm } from '#/features/kalkulator/types'
import type { ResepDetail, ResepPayload } from './types'

function numericValue(value: string): number {
  return value.trim() === '' ? Number.NaN : Number(value)
}

export function resepToForm(detail: ResepDetail): CalculatorForm {
  return {
    recipeName: detail.nama,
    servings: String(detail.jumlahPorsi),
    ingredients: detail.bahan.map((ingredient, index) => ({
      id: `${detail.id}-bahan-${index}`,
      name: ingredient.nama,
      usedAmount: String(ingredient.dipakai),
      usedUnit: ingredient.satuanDipakai,
      purchasePrice: String(ingredient.hargaBeli),
      purchaseAmount: String(ingredient.jumlahBeli),
      purchaseUnit: ingredient.satuanBeli,
    })),
    otherCosts: detail.biayaLain.map((cost, index) => ({
      id: `${detail.id}-biaya-${index}`,
      name: cost.nama,
      amountPerServing: String(cost.nominalPerPorsi),
    })),
    salePrice: detail.hargaJual === null ? '' : String(detail.hargaJual),
    targetMargin: String(detail.targetMargin),
  }
}

export function formToPayload(form: CalculatorForm): ResepPayload {
  return {
    nama: form.recipeName,
    jumlahPorsi: numericValue(form.servings),
    hargaJual:
      form.salePrice.trim() === '' ? null : numericValue(form.salePrice),
    targetMargin: numericValue(form.targetMargin),
    bahan: form.ingredients
      .filter((ingredient) =>
        [
          ingredient.name,
          ingredient.usedAmount,
          ingredient.purchasePrice,
          ingredient.purchaseAmount,
        ].some((value) => value.trim() !== ''),
      )
      .map((ingredient) => ({
        nama: ingredient.name,
        dipakai: numericValue(ingredient.usedAmount),
        satuanDipakai:
          ingredient.usedUnit as ResepPayload['bahan'][number]['satuanDipakai'],
        hargaBeli: numericValue(ingredient.purchasePrice),
        jumlahBeli: numericValue(ingredient.purchaseAmount),
        satuanBeli:
          ingredient.purchaseUnit as ResepPayload['bahan'][number]['satuanBeli'],
      })),
    biayaLain: form.otherCosts
      .filter(
        (cost) =>
          cost.name.trim() !== '' || cost.amountPerServing.trim() !== '',
      )
      .map((cost) => ({
        nama: cost.name,
        nominalPerPorsi: numericValue(cost.amountPerServing),
      })),
  }
}
