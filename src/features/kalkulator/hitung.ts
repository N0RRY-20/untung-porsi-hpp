import type {
  CalculatorForm,
  CalculatorResult,
  IngredientCalculation,
  IngredientInput,
  OtherCostCalculation,
  OtherCostInput,
  Unit,
} from './types'

const unitDefinitions: Partial<
  Record<Unit, { family: string; factor: number }>
> = {
  g: { family: 'massa', factor: 1 },
  kg: { family: 'massa', factor: 1000 },
  ml: { family: 'volume', factor: 1 },
  l: { family: 'volume', factor: 1000 },
  pcs: { family: 'hitung', factor: 1 },
}

function readNumber(rawValue: string): {
  value: number | null
  isInvalid: boolean
} {
  if (rawValue.trim() === '') return { value: null, isInvalid: false }

  const value = Number(rawValue)
  if (!Number.isFinite(value)) return { value: null, isInvalid: true }

  return { value, isInvalid: false }
}

function hasValue(value: string): boolean {
  return value.trim() !== ''
}

function calculateIngredient(input: IngredientInput): IngredientCalculation {
  const isActive = [
    input.name,
    input.usedAmount,
    input.purchasePrice,
    input.purchaseAmount,
  ].some(hasValue)

  const result: IngredientCalculation = {
    id: input.id,
    name: input.name.trim(),
    usedUnit: input.usedUnit,
    unitPrice: null,
    cost: null,
    errors: [],
    isActive,
  }

  if (!isActive) return result

  if (!input.name.trim()) result.errors.push('Nama bahan wajib diisi.')

  const usedAmount = readNumber(input.usedAmount)
  const purchasePrice = readNumber(input.purchasePrice)
  const purchaseAmount = readNumber(input.purchaseAmount)

  if (usedAmount.isInvalid) {
    result.errors.push('Jumlah dipakai harus berupa angka yang valid.')
  } else if (usedAmount.value === null) {
    result.errors.push('Isi jumlah dipakai.')
  } else if (usedAmount.value < 0) {
    result.errors.push('Jumlah dipakai tidak boleh negatif.')
  }

  if (purchasePrice.isInvalid) {
    result.errors.push('Harga beli harus berupa angka yang valid.')
  } else if (purchasePrice.value === null) {
    result.errors.push('Isi harga beli.')
  } else if (purchasePrice.value < 0) {
    result.errors.push('Harga beli tidak boleh kurang dari 0.')
  }

  if (purchaseAmount.isInvalid) {
    result.errors.push('Jumlah beli harus berupa angka yang valid.')
  } else if (purchaseAmount.value === null || purchaseAmount.value <= 0) {
    result.errors.push('Jumlah beli harus lebih dari 0.')
  }

  const usedUnit = unitDefinitions[input.usedUnit as Unit]
  const purchaseUnit = unitDefinitions[input.purchaseUnit as Unit]

  if (!usedUnit || !purchaseUnit) {
    result.errors.push('Satuan tidak dikenal. Pilih g, kg, ml, l, atau pcs.')
  } else if (usedUnit.family !== purchaseUnit.family) {
    result.errors.push(
      'Satuan dipakai dan satuan beli harus satu keluarga (massa, volume, atau pcs).',
    )
  }

  const usedValue = usedAmount.value
  const purchasePriceValue = purchasePrice.value
  const purchaseAmountValue = purchaseAmount.value
  if (
    usedValue !== null &&
    usedValue >= 0 &&
    purchasePriceValue !== null &&
    purchasePriceValue >= 0 &&
    purchaseAmountValue !== null &&
    purchaseAmountValue > 0 &&
    usedUnit !== undefined &&
    purchaseUnit !== undefined &&
    usedUnit.family === purchaseUnit.family
  ) {
    const purchaseAmountBase = purchaseAmountValue * purchaseUnit.factor
    const usedAmountBase = usedValue * usedUnit.factor
    const unitPriceBase = purchasePriceValue / purchaseAmountBase

    result.unitPrice = unitPriceBase * usedUnit.factor
    result.cost = unitPriceBase * usedAmountBase
  }

  return result
}

function calculateOtherCost(input: OtherCostInput): OtherCostCalculation {
  const isActive = input.name.trim() !== '' || hasValue(input.amountPerServing)
  const result: OtherCostCalculation = {
    id: input.id,
    name: input.name.trim(),
    amountPerServing: null,
    errors: [],
    isActive,
  }

  if (!isActive) return result
  if (!input.name.trim()) result.errors.push('Nama biaya wajib diisi.')

  const amount = readNumber(input.amountPerServing)
  if (amount.isInvalid) {
    result.errors.push('Nominal harus berupa angka yang valid.')
  } else if (amount.value === null) {
    result.errors.push('Isi nominal biaya per porsi.')
  } else if (amount.value < 0) {
    result.errors.push('Nominal biaya tidak boleh negatif.')
  } else {
    result.amountPerServing = amount.value
  }

  return result
}

export function calculate(form: CalculatorForm): CalculatorResult {
  const servingsValue = readNumber(form.servings)
  let servingsError: string | null = null

  if (servingsValue.isInvalid || servingsValue.value === null) {
    servingsError = 'Jumlah porsi harus lebih dari 0.'
  } else if (servingsValue.value <= 0) {
    servingsError = 'Jumlah porsi harus lebih dari 0.'
  } else if (!Number.isInteger(servingsValue.value)) {
    servingsError = 'Jumlah porsi harus berupa bilangan bulat lebih dari 0.'
  }

  const ingredients = form.ingredients.map(calculateIngredient)
  const otherCosts = form.otherCosts.map(calculateOtherCost)
  const totalIngredients = ingredients.reduce(
    (total, ingredient) => total + (ingredient.cost ?? 0),
    0,
  )
  const totalOtherPerServing = otherCosts.reduce(
    (total, otherCost) => total + (otherCost.amountPerServing ?? 0),
    0,
  )

  const hasIngredient = ingredients.some((ingredient) => ingredient.isActive)
  const hasIncompleteIngredient = ingredients.some(
    (ingredient) => ingredient.isActive && ingredient.errors.length > 0,
  )
  const hasIncompleteOtherCost = otherCosts.some(
    (otherCost) => otherCost.isActive && otherCost.errors.length > 0,
  )
  const canCalculateHpp =
    servingsError === null &&
    hasIngredient &&
    !hasIncompleteIngredient &&
    !hasIncompleteOtherCost
  const hpp = canCalculateHpp
    ? totalIngredients / (servingsValue.value as number) + totalOtherPerServing
    : null

  const salePriceInput = readNumber(form.salePrice)
  const hasSalePrice = hasValue(form.salePrice)
  let salePriceError: string | null = null
  if (hasSalePrice) {
    if (salePriceInput.isInvalid || salePriceInput.value === null) {
      salePriceError = 'Harga jual harus berupa angka lebih dari 0.'
    } else if (salePriceInput.value <= 0) {
      salePriceError = 'Harga jual harus lebih dari 0.'
    }
  }
  const salePrice =
    hasSalePrice && salePriceError === null ? salePriceInput.value : null
  const profit = hpp !== null && salePrice !== null ? salePrice - hpp : null
  const margin =
    profit !== null && salePrice !== null ? (profit / salePrice) * 100 : null

  const targetMarginInput = readNumber(form.targetMargin)
  let targetMarginError: string | null = null
  if (
    targetMarginInput.isInvalid ||
    targetMarginInput.value === null ||
    targetMarginInput.value < 0 ||
    targetMarginInput.value >= 100
  ) {
    targetMarginError = 'Target margin harus 0% sampai di bawah 100%.'
  }
  const targetMargin =
    targetMarginError === null ? targetMarginInput.value : null
  const recommendedPrice =
    hpp !== null && targetMargin !== null
      ? Math.ceil(hpp / (1 - targetMargin / 100) / 100) * 100
      : null

  return {
    ingredients,
    otherCosts,
    totalIngredients,
    totalOtherPerServing,
    hpp,
    salePrice,
    profit,
    margin,
    targetMargin,
    recommendedPrice,
    servingsError,
    salePriceError,
    targetMarginError,
  }
}
