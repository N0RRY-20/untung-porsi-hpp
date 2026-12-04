export type Unit = 'g' | 'kg' | 'ml' | 'l' | 'pcs'

export type IngredientInput = {
  id: string
  name: string
  usedAmount: string
  usedUnit: string
  purchasePrice: string
  purchaseAmount: string
  purchaseUnit: string
}

export type OtherCostInput = {
  id: string
  name: string
  amountPerServing: string
}

export type CalculatorForm = {
  recipeName: string
  servings: string
  ingredients: IngredientInput[]
  otherCosts: OtherCostInput[]
  salePrice: string
  targetMargin: string
}

export type IngredientCalculation = {
  id: string
  name: string
  usedUnit: string
  unitPrice: number | null
  cost: number | null
  errors: string[]
  isActive: boolean
}

export type OtherCostCalculation = {
  id: string
  name: string
  amountPerServing: number | null
  errors: string[]
  isActive: boolean
}

export type CalculatorResult = {
  ingredients: IngredientCalculation[]
  otherCosts: OtherCostCalculation[]
  totalIngredients: number
  totalOtherPerServing: number
  hpp: number | null
  salePrice: number | null
  profit: number | null
  margin: number | null
  targetMargin: number | null
  recommendedPrice: number | null
  servingsError: string | null
  salePriceError: string | null
  targetMarginError: string | null
}
